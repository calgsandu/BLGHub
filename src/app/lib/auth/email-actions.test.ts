import { beforeEach, describe, expect, it, vi } from "vitest";

const { requestPasswordReset, resetPassword, sendVerificationEmail, checkPublicRateLimit } = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  sendVerificationEmail: vi.fn(),
  checkPublicRateLimit: vi.fn(),
}));

vi.mock("./server", () => ({
  auth: {
    requestPasswordReset,
    resetPassword,
    sendVerificationEmail,
    signIn: { email: vi.fn() },
    signUp: { email: vi.fn() },
  },
}));
vi.mock("../email/rate-limit", () => ({ checkPublicRateLimit }));
vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers({ "x-forwarded-for": "203.0.113.10" })),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./player", () => ({ createOrLinkPlayer: vi.fn() }));

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  checkPublicRateLimit.mockResolvedValue(true);
});

describe("auth email actions", () => {
  it("returns the same reset response whether Neon knows the email or not", async () => {
    requestPasswordReset
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: "USER_NOT_FOUND" } });
    const { requestPasswordResetAction } = await import("./actions");

    expect(await requestPasswordResetAction({}, form({ email: "ana@example.com" }))).toEqual({ ok: true });
    expect(await requestPasswordResetAction({}, form({ email: "missing@example.com" }))).toEqual({ ok: true });
  });

  it("passes the token only to Neon resetPassword", async () => {
    resetPassword.mockResolvedValue({ error: null });
    const { resetPasswordAction } = await import("./actions");

    await resetPasswordAction({}, form({
      token: "token-1",
      newPassword: "new-password",
      confirmPassword: "new-password",
    }));

    expect(resetPassword).toHaveBeenCalledWith({ newPassword: "new-password", token: "token-1" });
  });
});
