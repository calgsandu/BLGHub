import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";

const { requireAdmin, requireUser } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  requireUser: vi.fn(),
}));
vi.mock("./auth/session", () => ({ requireAdmin, requireUser }));

import { signImageUpload } from "./cloudinary";

beforeEach(() => {
  vi.clearAllMocks();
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

  it("withholds svg from non-admin uploads", async () => {
    const admin = await signImageUpload("blog");
    const user = await signImageUpload("teams");
    expect(admin.allowedFormats).toContain("svg");
    expect(user.allowedFormats).not.toContain("svg");
  });

  it("signs every constraint, not just the folder", async () => {
    const signature = await signImageUpload("teams");
    const payload = [
      `allowed_formats=${signature.allowedFormats}`,
      `folder=${signature.folder}`,
      `max_file_size=${signature.maxFileSize}`,
      `timestamp=${signature.timestamp}`,
    ].join("&");
    const expected = createHash("sha1").update(`${payload}s3cret`).digest("hex");

    // Cloudinary recomputes this from the fields the browser posts, so a client
    // that drops max_file_size or widens allowed_formats fails the check there.
    expect(signature.signature).toBe(expected);
  });
});
