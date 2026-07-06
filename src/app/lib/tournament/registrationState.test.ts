import { describe, expect, it } from "vitest";
import { canTransition, isRosterComplete, nextAfterApproval, type RegState } from "./registrationState";

describe("canTransition", () => {
  const valid: Array<[RegState, RegState]> = [
    ["draft", "complete"],
    ["complete", "draft"], // slot părăsit → roster incomplet
    ["complete", "pending"],
    ["pending", "approved"],
    ["pending", "rejected"],
    ["pending", "waitlisted"],
    ["waitlisted", "approved"],
    ["waitlisted", "rejected"],
    ["approved", "checked_in"],
    ["approved", "no_show"],
  ];
  it.each(valid)("permite %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  const invalid: Array<[RegState, RegState]> = [
    ["draft", "approved"],
    ["draft", "pending"],
    ["checked_in", "draft"],
    ["checked_in", "no_show"],
    ["rejected", "pending"],
    ["rejected", "approved"],
    ["no_show", "checked_in"],
    ["approved", "draft"],
  ];
  it.each(invalid)("interzice %s → %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });
});

describe("nextAfterApproval", () => {
  it("aprobă direct când sunt sloturi", () => {
    expect(nextAfterApproval(true)).toBe("approved");
  });
  it("trimite în waitlist când e plin", () => {
    expect(nextAfterApproval(false)).toBe("waitlisted");
  });
});

describe("isRosterComplete", () => {
  it("complet la minim atins", () => {
    expect(isRosterComplete(5, 5)).toBe(true);
    expect(isRosterComplete(6, 5)).toBe(true);
  });
  it("incomplet sub minim", () => {
    expect(isRosterComplete(4, 5)).toBe(false);
    expect(isRosterComplete(0, 1)).toBe(false);
  });
});
