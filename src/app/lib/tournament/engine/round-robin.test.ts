import { describe, it, expect } from "vitest";
import { roundRobin } from "./round-robin";
import type { EngineEntry } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

function pairKey(a: number, b: number) { return [a, b].sort((x, y) => x - y).join("-"); }

describe("round_robin generate", () => {
  it("n=4 → 6 matches, every pair exactly once", () => {
    const { matches } = roundRobin.generate(entries(4), {});
    expect(matches).toHaveLength(6);
    const pairs = matches.map((m) => pairKey(m.participants[0].entryId!, m.participants[1].entryId!));
    expect(new Set(pairs).size).toBe(6);
    expect(matches.every((m) => m.bracket === "group")).toBe(true);
    expect(matches.every((m) => m.nextMatchKey === null)).toBe(true);
  });
  it("n=5 → 10 matches (bye each round, no null participants)", () => {
    const { matches } = roundRobin.generate(entries(5), {});
    expect(matches).toHaveLength(10);
    expect(matches.every((m) => m.participants[0].entryId && m.participants[1].entryId)).toBe(true);
    const pairs = matches.map((m) => pairKey(m.participants[0].entryId!, m.participants[1].entryId!));
    expect(new Set(pairs).size).toBe(10);
  });
});

describe("round_robin onResult", () => {
  it("higher score wins, no advancement", () => {
    const eff = roundRobin.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 3 }, { slot: 2, score: 1 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.advanceWinnerToMatchId).toBeNull();
  });
  it("equal score = draw (no winner)", () => {
    const eff = roundRobin.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 2 }, { slot: 2, score: 2 }],
    });
    expect(eff.winnerEntryId).toBeNull();
    expect(eff.perParticipant.every((p) => !p.isWinner)).toBe(true);
  });
});
