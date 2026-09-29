import { describe, expect, it } from "vitest";
import { parseCs2Stats, toPlayerStats } from "./stats";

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
  it("citește victoriile, seriile și ultimele rezultate", () => {
    const s = parseCs2Stats({
      Matches: "120",
      Wins: "66",
      "Current Win Streak": "3",
      "Longest Win Streak": "9",
      "Recent Results": ["1", "0", "1", "1", "1"],
    });
    expect(s).toMatchObject({ wins: 66, streak: 3, longestStreak: 9, recent: [true, false, true, true, true] });
  });
  it("null la lifetime lipsă sau nenumeric", () => {
    expect(parseCs2Stats(undefined)).toBeNull();
    expect(parseCs2Stats({ Matches: "abc" })).toBeNull();
  });
});

describe("toPlayerStats", () => {
  it("mapează elo + lifetime pe barele cardului", () => {
    const rows = toPlayerStats(2000, 9, { matches: 900, winRate: 50, kd: 1.1, hsPercent: 42.5 });
    expect(rows.map((r) => [r.label, r.value, r.meter])).toEqual([
      ["Elo lvl 9", "2000", "50%"],
      ["K/D", "1.10", "50%"],
      ["HS", "43%", "50%"],
      ["Win, 900 meciuri", "50%", "50%"],
    ]);
  });
  it("bara rămâne în 4-100% la valori extreme", () => {
    const [elo] = toPlayerStats(4000, 10, null);
    expect(elo.meter).toBe("100%");
    expect(toPlayerStats(undefined, undefined, { matches: 10, winRate: 0, kd: 0.2, hsPercent: 5 })[0].meter).toBe("4%");
  });
  it("fără elo și fără meciuri → nimic de arătat", () => {
    expect(toPlayerStats(undefined, undefined, null)).toEqual([]);
    expect(toPlayerStats(undefined, undefined, { matches: 0, winRate: 0, kd: 0, hsPercent: 0 })).toEqual([]);
  });
});
