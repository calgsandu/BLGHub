import { afterEach, describe, expect, it, vi } from "vitest";
import { createAuthClient } from "@neondatabase/auth";
import { passwordErrorText } from "./password-error";

/** Runs the real Neon client against a refused request, the way /cont/setari does. */
async function refusedWith(status: number, body: object) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
  const client = createAuthClient("http://localhost/api/auth");
  return client.changePassword({ currentPassword: "veche-gresita", newPassword: "noua-parola" }).then(
    ({ error }) => error,
    (error: unknown) => error,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("passwordErrorText", () => {
  it("tells a Google-only account that it has no password", async () => {
    const error = await refusedWith(400, { code: "CREDENTIAL_ACCOUNT_NOT_FOUND", message: "Credential account not found" });
    expect(passwordErrorText(error)).toContain("intră cu Google");
  });

  it("names a wrong current password", async () => {
    const error = await refusedWith(400, { code: "INVALID_PASSWORD", message: "Invalid password" });
    expect(passwordErrorText(error)).toBe("Parola curentă nu e corectă.");
  });

  it("keeps our own rate-limit message and hides everything else", async () => {
    expect(passwordErrorText(await refusedWith(429, { message: "Prea multe încercări." }))).toBe("Prea multe încercări.");
    expect(passwordErrorText(new TypeError("Load failed"))).toBe("Parola nu a putut fi schimbată. Încearcă din nou.");
  });
});
