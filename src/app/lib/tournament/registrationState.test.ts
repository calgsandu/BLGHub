import { describe, expect, it } from "vitest";
import { canTransition, isRosterComplete, nextAfterApproval, pickSlotRole, type RegState } from "./registrationState";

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
    ["approved", "rejected"], // retras din turneu de admin
    ["checked_in", "rejected"], // idem, după check-in
    ["rejected", "approved"], // adminul s-a răzgândit
    ["rejected", "waitlisted"], // idem, dar turneul s-a umplut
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
    ["draft", "rejected"], // netrimisă: nu e nimic de respins
    ["waitlisted", "waitlisted"], // re-aprobarea nu o mută la coadă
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

describe("pickSlotRole", () => {
  it("titular cât timp e loc", () => {
    expect(pickSlotRole(0, 0, 5, 2)).toBe("player");
    expect(pickSlotRole(4, 0, 5, 2)).toBe("player");
  });
  it("rezervă când titularii sunt plini", () => {
    expect(pickSlotRole(5, 0, 5, 2)).toBe("sub");
    expect(pickSlotRole(5, 1, 5, 2)).toBe("sub");
  });
  it("null când totul e plin", () => {
    expect(pickSlotRole(5, 2, 5, 2)).toBeNull();
  });
  it("solo: un singur slot, fără rezerve", () => {
    expect(pickSlotRole(1, 0, 1, 0)).toBeNull();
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
