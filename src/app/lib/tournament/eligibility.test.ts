import { describe, expect, it } from "vitest";
import { checkEligibility } from "./eligibility";

const player = (over: Partial<{ faceitId: string | null; faceitSkillLevel: number | null }> = {}) => ({
  faceitId: "abc",
  faceitSkillLevel: 7,
  ...over,
});

describe("checkEligibility", () => {
  it("ok fără cerințe", () => {
    expect(checkEligibility({ requireFaceitLinked: false, minFaceitLevel: null }, player({ faceitId: null }))).toBeNull();
  });
  it("cere FACEIT legat", () => {
    expect(
      checkEligibility({ requireFaceitLinked: true, minFaceitLevel: null }, player({ faceitId: null })),
    ).toMatch(/FACEIT/);
    expect(checkEligibility({ requireFaceitLinked: true, minFaceitLevel: null }, player())).toBeNull();
  });
  it("cere nivel minim", () => {
    expect(
      checkEligibility({ requireFaceitLinked: true, minFaceitLevel: 8 }, player({ faceitSkillLevel: 7 })),
    ).toMatch(/nivel/i);
    expect(checkEligibility({ requireFaceitLinked: true, minFaceitLevel: 5 }, player())).toBeNull();
  });
  it("nivel minim implică FACEIT legat chiar fără requireFaceitLinked", () => {
    expect(
      checkEligibility({ requireFaceitLinked: false, minFaceitLevel: 3 }, player({ faceitId: null, faceitSkillLevel: null })),
    ).toMatch(/FACEIT/);
  });
});
