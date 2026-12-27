import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";

const { requireAdmin, requireUser } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireUser: vi.fn(),
}));
const { checkPublicRateLimit } = vi.hoisted(() => ({ checkPublicRateLimit: vi.fn() }));
vi.mock("./auth/session", () => ({ requireAdmin, requireUser }));
vi.mock("./email/rate-limit", () => ({ checkPublicRateLimit }));

import { signImageUpload } from "./cloudinary";

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue({ id: "u1" });
  checkPublicRateLimit.mockResolvedValue(true);
  process.env.CLOUDINARY_CLOUD_NAME = "blg";
  process.env.CLOUDINARY_API_KEY = "key";
  process.env.CLOUDINARY_API_SECRET = "s3cret";
});

describe("signImageUpload", () => {
  it("requires an admin for folders that back public site content", async () => {
    for (const folder of ["partners", "games", "tournaments", "players", "blog"] as const) {
      await signImageUpload(folder);
    }
    expect(requireAdmin).toHaveBeenCalledTimes(5);
    expect(requireUser).not.toHaveBeenCalled();
  });

  it("lets any signed-in account upload a team logo", async () => {
    await signImageUpload("teams");
    expect(requireUser).toHaveBeenCalledOnce();
    expect(requireAdmin).not.toHaveBeenCalled();
  });

  it("refuses a folder outside the allowlist", async () => {
    // Path traversal into another Cloudinary folder, or into the account root.
    await expect(
      signImageUpload("../../" as unknown as "teams"),
    ).rejects.toThrow("Folder invalid.");
  });

  it("never offers svg — the Cloudinary account rejects it", async () => {
    const admin = await signImageUpload("blog");
    const user = await signImageUpload("teams");
    expect(admin.allowedFormats).not.toContain("svg");
    expect(user.allowedFormats).not.toContain("svg");
  });

  it("signs the folder and the format allowlist", async () => {
    const signature = await signImageUpload("teams");
    const payload = [
      `allowed_formats=${signature.allowedFormats}`,
      `folder=${signature.folder}`,
      "overwrite=0",
      `public_id=${signature.publicId}`,
      `timestamp=${signature.timestamp}`,
    ].join("&");
    const expected = createHash("sha1").update(`${payload}s3cret`).digest("hex");

    // Cloudinary recomputes this from the fields the browser posts, so a client
    // that widens allowed_formats fails the check there.
    expect(signature.signature).toBe(expected);
  });

  it("ties every signature to one file and stops an account that asks for too many", async () => {
    const [a, b] = [await signImageUpload("teams"), await signImageUpload("teams")];
    expect(a.publicId).not.toBe(b.publicId);

    checkPublicRateLimit.mockResolvedValue(false);
    await expect(signImageUpload("teams")).rejects.toThrow(/Prea multe/);
  });

  it("keeps max_file_size out of the signature", async () => {
    // Cloudinary drops max_file_size before hashing (it belongs to an upload
    // preset, not the upload API), so signing it made every upload fail with
    // "Invalid Signature". Regression guard.
    const signature = await signImageUpload("teams");
    const withSize = [
      `allowed_formats=${signature.allowedFormats}`,
      `folder=${signature.folder}`,
      `max_file_size=${10 * 1024 * 1024}`,
      "overwrite=0",
      `public_id=${signature.publicId}`,
      `timestamp=${signature.timestamp}`,
    ].join("&");
    const wrong = createHash("sha1").update(`${withSize}s3cret`).digest("hex");

    expect(signature.signature).not.toBe(wrong);
  });
});
