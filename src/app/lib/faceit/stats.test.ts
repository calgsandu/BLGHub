import { describe, expect, it } from "vitest";
import { parseCs2Stats } from "./stats";

describe("parseCs2Stats", () => {
  it("extrage stats din lifetime (stringuri FACEIT)", () => {
    const lifetime = {
      Matches: "412",
      "Win Rate %": "53",
      "Average K/D Ratio": "1.12",
      "Average Headshots %": "47",
    };
    expect(parseCs2Stats(lifetime)).toEqual({
      matches: 412,
      winRate: 53,
      kd: 1.12,
      hsPercent: 47,
    });
  });
  it("null la lifetime lipsă sau nenumeric", () => {
    expect(parseCs2Stats(undefined)).toBeNull();
    expect(parseCs2Stats({ Matches: "abc" })).toBeNull();
  });
});
