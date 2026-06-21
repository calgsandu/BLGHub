import { describe, it, expect } from "vitest";
import { singleElim } from "./single-elim";
import type { EngineEntry, ResultContext } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: (i + 1) * 10, seed: i + 1, label: `E${i + 1}` }));

describe("singleElim.generate", () => {
  it("builds a 7-match, 3-round bracket for 8 entries", () => {
    const { matches } = singleElim.generate(entries(8), {});
    expect(matches.length).toBe(7);
    expect(new Set(matches.map((m) => m.round))).toEqual(new Set([1, 2, 3]));
    expect(matches.filter((m) => m.round === 1).length).toBe(4);
    const finals = matches.filter((m) => m.bracket === "final");
    expect(finals.length).toBe(1);
    expect(finals[0].nextMatchKey).toBeNull();
  });

  it("seeds round 1 so seed 1 plays seed 8 and top seeds are in opposite halves", () => {
    const { matches } = singleElim.generate(entries(8), {});
    const r1 = matches.filter((m) => m.round === 1).sort((a, b) => a.position - b.position);
    const seeds = (m: (typeof r1)[number]) => m.participants.map((p) => (p.entryId ? p.entryId / 10 : null));
    expect(seeds(r1[0])).toEqual([1, 8]); // top match
    // seed 2 must be in a different round-1 match than seed 1
    const seed1Match = r1.find((m) => seeds(m).includes(1));
    const seed2Match = r1.find((m) => seeds(m).includes(2));
    expect(seed1Match).not.toBe(seed2Match);
  });

  it("rounds an 8-slot bracket for 6 entries with 2 byes (top seeds get the byes)", () => {
    const { matches } = singleElim.generate(entries(6), {});
    expect(matches.length).toBe(7); // bracket size still 8
    const r1 = matches.filter((m) => m.round === 1);
    const byeMatches = r1.filter((m) => m.participants.some((p) => p.entryId === null));
    expect(byeMatches.length).toBe(2);
    // the lone entries in bye matches are seeds 1 and 2
    const byeSeeds = byeMatches
      .map((m) => m.participants.find((p) => p.entryId !== null)!.entryId! / 10)
      .sort((a, b) => a - b);
    expect(byeSeeds).toEqual([1, 2]);
  });

  it("links every non-final match to a valid parent (a tree to one final)", () => {
    const { matches } = singleElim.generate(entries(8), {});
    const keys = new Set(matches.map((m) => m.key));
    for (const m of matches) {
      if (m.bracket === "final") continue;
      expect(m.nextMatchKey).not.toBeNull();
      expect(keys.has(m.nextMatchKey!)).toBe(true);
      expect([1, 2]).toContain(m.nextSlot);
    }
  });

  it("handles 2 entries (single final match)", () => {
    const { matches } = singleElim.generate(entries(2), {});
    expect(matches.length).toBe(1);
    expect(matches[0].bracket).toBe("final");
    expect(matches[0].participants.map((p) => p.entryId)).toEqual([10, 20]);
  });
});

describe("singleElim.onResult", () => {
  const ctx = (over: Partial<ResultContext>): ResultContext => ({
    match: { round: 1, bracket: "winners", position: 0, nextMatchId: 5, nextSlot: 1, loserNextMatchId: null, loserNextSlot: null },
    participants: [{ slot: 1, entryId: 10 }, { slot: 2, entryId: 20 }],
    scores: [{ slot: 1, score: 2 }, { slot: 2, score: 1 }],
    ...over,
  });

  it("higher score wins and advances to the match's next slot", () => {
    const e = singleElim.onResult(ctx({}));
    expect(e.winnerEntryId).toBe(10);
    expect(e.loserEntryId).toBe(20);
    expect(e.advanceWinnerToMatchId).toBe(5);
    expect(e.advanceWinnerToSlot).toBe(1);
    expect(e.perParticipant.find((p) => p.slot === 1)!.isWinner).toBe(true);
    expect(e.perParticipant.find((p) => p.slot === 2)!.isWinner).toBe(false);
  });

  it("final match (no next) yields a champion and no advance", () => {
    const e = singleElim.onResult(
      ctx({ match: { round: 3, bracket: "final", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null } }),
    );
    expect(e.winnerEntryId).toBe(10);
    expect(e.advanceWinnerToMatchId).toBeNull();
  });
});
