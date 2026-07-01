import { describe, expect, it } from "vitest";
import { tournamentEnrollmentPath } from "./registration";

describe("tournamentEnrollmentPath", () => {
  it("points to the tournament-specific enrollment route", () => {
    expect(tournamentEnrollmentPath("test")).toBe("/turnee/test/inscriere");
  });
});
