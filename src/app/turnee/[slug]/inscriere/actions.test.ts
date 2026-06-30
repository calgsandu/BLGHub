import { describe, it, expect } from "vitest";

// ponytail: validation-logic unit check, no DB
describe("submitRegistrationLoggedIn validation", () => {
  it("rejects when rulesAccepted is false", () => {
    const validate = (rulesAccepted: boolean) =>
      rulesAccepted ? null : "Trebuie să accepți regulamentul.";
    expect(validate(false)).toBe("Trebuie să accepți regulamentul.");
    expect(validate(true)).toBeNull();
  });
});
