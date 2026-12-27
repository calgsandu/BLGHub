import { describe, it, expect } from "vitest";
import { basePoints, sizeFactor, awardForPlacement, computePlacements, eloBonus } from "./points";
import type { MatchView } from "../db/queries/matches";

describe("basePoints", () => {
  it("tiers by placement", () => {
    expect(basePoints(1)).toBe(100);
    expect(basePoints(2)).toBe(70);
    expect(basePoints(3)).toBe(50);
    expect(basePoints(4)).toBe(35);
    expect(basePoints(5)).toBe(20);
    expect(basePoints(8)).toBe(20);
    expect(basePoints(9)).toBe(10);
    expect(basePoints(16)).toBe(10);
    expect(basePoints(17)).toBe(5);
  });
  it("clamps placement <= 1 to champion tier", () => {
    expect(basePoints(0)).toBe(100);
  });
});

describe("sizeFactor", () => {
  it("is at least 1 for tiny fields", () => {
    expect(sizeFactor(1)).toBe(1);
    expect(sizeFactor(2)).toBe(1);
  });
  it("scales with log2 of the field", () => {
    expect(sizeFactor(4)).toBe(2);
    expect(sizeFactor(16)).toBe(4);
  });
});

describe("eloBonus", () => {
  it("returns 0 for zero/negative elo", () => {
    expect(eloBonus(0)).toBe(0);
    expect(eloBonus(-50)).toBe(0);
  });
  it("scales elo by 1/40, rounded", () => {
    expect(eloBonus(1000)).toBe(25);
    expect(eloBonus(2000)).toBe(50);
    expect(eloBonus(1234)).toBe(31); // round(30.85)
  });
});

describe("awardForPlacement", () => {
  it("multiplies base by size factor and rounds", () => {
    expect(awardForPlacement(1, 16)).toBe(400); // 100 * 4
    expect(awardForPlacement(3, 8)).toBe(150); // 50 * 3
    expect(awardForPlacement(1, 2)).toBe(100); // factor floored to 1
  });
});

function m(round: number, status: "pending" | "done", parts: { entryId: number; isWinner: boolean }[]): MatchView {
  return {
    id: round * 100 + parts[0].entryId, round, roundLabel: null, bracket: "winners",
    position: 1, bestOf: 1, status, streamUrl: null, nextMatchId: null,
    participants: parts.map((p, i) => ({
      slot: i + 1, entryId: p.entryId, name: `E${p.entryId}`,
      score: null, placement: null, points: null, isWinner: p.isWinner,
    })),
  };
}

describe("computePlacements (elimination)", () => {
  it("champion ranks first, runner-up second, earlier losers later", () => {
    // 4-entry single elim: SF round 1, final round 2. Entry 1 wins all.
    const matches: MatchView[] = [
      m(1, "done", [{ entryId: 1, isWinner: true }, { entryId: 4, isWinner: false }]),
      m(1, "done", [{ entryId: 2, isWinner: true }, { entryId: 3, isWinner: false }]),
      m(2, "done", [{ entryId: 1, isWinner: true }, { entryId: 2, isWinner: false }]),
    ];
    const pl = computePlacements(matches, "single_elim");
    expect(pl.get(1)).toBe(1); // champion (never lost)
    expect(pl.get(2)).toBe(2); // lost in final (round 2)
    expect(pl.get(3)).toBeGreaterThan(2); // lost in round 1
    expect(pl.get(4)).toBeGreaterThan(2);
  });

  it("puts the winner of the final first even if they came up from the losers bracket", () => {
    const final = m(5, "done", [{ entryId: 1, isWinner: false }, { entryId: 2, isWinner: true }]);
    const matches: MatchView[] = [
      m(1, "done", [{ entryId: 1, isWinner: true }, { entryId: 2, isWinner: false }]), // 2 pierde prima dată
      m(3, "done", [{ entryId: 3, isWinner: false }, { entryId: 2, isWinner: true }]),
      { ...final, bracket: "final" },
    ];
    expect([...computePlacements(matches, "double_elim")].sort((a, b) => a[1] - b[1])).toEqual([[2, 1], [1, 2], [3, 3]]);
  });

  it("gives the same placement to entries knocked out in the same round", () => {
    const matches: MatchView[] = [
      m(1, "done", [{ entryId: 1, isWinner: true }, { entryId: 4, isWinner: false }]),
      m(1, "done", [{ entryId: 2, isWinner: true }, { entryId: 3, isWinner: false }]),
      m(2, "done", [{ entryId: 1, isWinner: true }, { entryId: 2, isWinner: false }]),
    ];
    const pl = computePlacements(matches, "single_elim");
    expect([pl.get(3), pl.get(4)]).toEqual([3, 3]);
  });

  it("returns empty for no matches", () => {
    expect(computePlacements([], "single_elim").size).toBe(0);
  });
});

describe("computePlacements (round_robin)", () => {
  it("uses standings rank", () => {
    // Entry 1 beats 2 and 3; entry 2 beats 3.
    const rr = (round: number, a: number, b: number, sa: number, sb: number): MatchView => ({
      id: round, round, roundLabel: null, bracket: "group", position: 1, bestOf: 1,
      status: "done", streamUrl: null, nextMatchId: null,
      participants: [
        { slot: 1, entryId: a, name: `E${a}`, score: sa, placement: null, points: null, isWinner: sa > sb },
        { slot: 2, entryId: b, name: `E${b}`, score: sb, placement: null, points: null, isWinner: sb > sa },
      ],
    });
    const matches = [rr(1, 1, 2, 16, 10), rr(2, 1, 3, 16, 5), rr(3, 2, 3, 16, 12)];
    const pl = computePlacements(matches, "round_robin");
    expect(pl.get(1)).toBe(1);
    expect(pl.get(2)).toBe(2);
    expect(pl.get(3)).toBe(3);
  });
});
