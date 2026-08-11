import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const authDir = join(process.cwd(), "src/app/autentificare");
const read = (path: string) => readFileSync(join(authDir, path), "utf8");

describe("auth email UI", () => {
  it("routes forgot, reset, and verification through real forms", () => {
    expect(read("LoginForm.tsx")).toContain("/autentificare?tab=forgot");
    expect(read("page.tsx")).toContain("ForgotPasswordForm");
    expect(read("ForgotPasswordForm.tsx")).toContain("requestPasswordResetAction");
    expect(read("ResetPasswordForm.tsx")).toContain("resetPasswordAction");
    expect(read("verifica/page.tsx")).toContain("VerificationForm");
    expect(read("VerificationForm.tsx")).toContain("resendVerificationAction");
  });

  it("redirects signup to the verification experience", () => {
    const actions = readFileSync(join(process.cwd(), "src/app/lib/auth/actions.ts"), "utf8");
    expect(actions).toContain("/autentificare/verifica?email=");
  });
});
