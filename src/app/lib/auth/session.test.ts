import { describe, it, expect, vi, beforeEach } from "vitest";

const { getSession, redirect, getUserRole } = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`REDIRECT:${url}`); }),
  getUserRole: vi.fn(),
}));

vi.mock("./server", () => ({ auth: { getSession } }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("../db/queries/users", () => ({ getUserRole }));

import { getCurrentUser, requireUser, isAdminEmail, requireAdmin } from "./session";

beforeEach(() => {
  getSession.mockReset();
  redirect.mockClear();
  getUserRole.mockReset();
  getUserRole.mockResolvedValue("user");
  process.env.ADMIN_EMAILS = "boss@blg.gg, Admin@Blg.GG";
});

describe("getCurrentUser", () => {
  it("returns null when unauthenticated", async () => {
    getSession.mockResolvedValue({ data: null });
    expect(await getCurrentUser()).toBeNull();
  });
  it("returns the user when authenticated", async () => {
    getSession.mockResolvedValue({ data: { user: { id: "u1", email: "a@b.c" } } });
    expect(await getCurrentUser()).toEqual({ id: "u1", email: "a@b.c" });
  });
});

describe("isAdminEmail", () => {
  it("matches allowlist case-insensitively and trimmed", () => {
    expect(isAdminEmail("boss@blg.gg")).toBe(true);
    expect(isAdminEmail("ADMIN@blg.gg")).toBe(true);
    expect(isAdminEmail("nope@blg.gg")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
  });
});

describe("requireUser", () => {
  it("redirects to /autentificare when unauthenticated", async () => {
    getSession.mockResolvedValue({ data: null });
    await expect(requireUser()).rejects.toThrow("REDIRECT:/autentificare");
  });
});

describe("requireAdmin", () => {
  it("redirects to /autentificare when unauthenticated", async () => {
    getSession.mockResolvedValue({ data: null });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/autentificare");
  });
  it("redirects to / when authenticated but not an admin", async () => {
    getSession.mockResolvedValue({ data: { user: { id: "u1", email: "nope@blg.gg" } } });
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/");
  });
  it("returns the user when an admin with a verified address", async () => {
    const user = { id: "u1", email: "boss@blg.gg", emailVerified: true };
    getSession.mockResolvedValue({ data: { user } });
    expect(await requireAdmin()).toEqual(user);
  });
  it("accepts a non-allowlisted user whose neon_auth role is admin", async () => {
    const user = { id: "u2", email: "granted@blg.gg", emailVerified: true };
    getSession.mockResolvedValue({ data: { user } });
    getUserRole.mockResolvedValue("admin");
    expect(await requireAdmin()).toEqual(user);
    expect(getUserRole).toHaveBeenCalledWith("u2");
  });
  it("refuses an allowlisted address that has not been verified", async () => {
    // Otherwise anyone can sign up as an allowlisted address that has no account
    // yet and walk straight into /admin.
    getSession.mockResolvedValue({ data: { user: { id: "u1", email: "boss@blg.gg" } } });
    await expect(requireAdmin()).rejects.toThrow(
      "REDIRECT:/autentificare/verifica?email=boss%40blg.gg",
    );
  });
});
