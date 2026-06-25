import { describe, it, expect } from "vitest";
import { brPoints } from "./br-points";
import type { EngineEntry } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

describe("br_points generate", () => {
  it("rounds=3, n=5 → 3 lobbies each with 5 participants", () => {
    const { matches } = brPoints.generate(entries(5), { rounds: 3 });
    expect(matches).toHaveLength(3);
    expect(matches.every((m) => m.participants.length === 5)).toBe(true);
    expect(matches.every((m) => m.bracket === "group")).toBe(true);
  });
  it("defaults to 3 rounds when unspecified", () => {
    expect(brPoints.generate(entries(4), {}).matches).toHaveLength(3);
  });
});

describe("br_points onResult", () => {
  it("placement → points via default table; 1st is winner", () => {
    const eff = brPoints.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }, { slot: 3, entryId: 3 }],
      scores: [{ slot: 1, score: 1 }, { slot: 2, score: 2 }, { slot: 3, score: 3 }],
    });
    const p1 = eff.perParticipant.find((p) => p.slot === 1)!;
    expect(p1.score).toBe(10);
    expect(p1.isWinner).toBe(true);
    const p3 = eff.perParticipant.find((p) => p.slot === 3)!;
    expect(p3.score).toBe(6);
    expect(p3.isWinner).toBe(false);
    expect(eff.winnerEntryId).toBe(1);
  });
  it("placement beyond table → 0 points", () => {
    const eff = brPoints.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }],
      scores: [{ slot: 1, score: 99 }],
    });
    expect(eff.perParticipant[0].score).toBe(0);
  });
});
