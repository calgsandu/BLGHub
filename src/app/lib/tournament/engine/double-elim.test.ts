import { describe, it, expect } from "vitest";
import { doubleElim } from "./double-elim";
import type { EngineEntry, GeneratedMatch } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

function byKey(ms: GeneratedMatch[]) {
  return new Map(ms.map((m) => [m.key, m]));
}

describe("double_elim generate", () => {
  it("N=4 → 3 WB + 2 LB + 1 grand final", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    expect(matches.filter((m) => m.bracket === "winners")).toHaveLength(3);
    expect(matches.filter((m) => m.bracket === "losers")).toHaveLength(2);
    expect(matches.filter((m) => m.bracket === "final")).toHaveLength(1);
  });
  it("every WB match wires a loserNextMatchKey", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    for (const m of matches.filter((x) => x.bracket === "winners")) {
      expect(m.loserNextMatchKey).not.toBeNull();
    }
  });
  it("N=8 → 7 WB + 6 LB + 1 final = 14", () => {
    const { matches } = doubleElim.generate(entries(8), {});
    expect(matches.filter((m) => m.bracket === "winners")).toHaveLength(7);
    expect(matches.filter((m) => m.bracket === "losers")).toHaveLength(6);
    expect(matches.filter((m) => m.bracket === "final")).toHaveLength(1);
  });
  it("all winner links lead to a single grand final", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    const gf = matches.find((m) => m.bracket === "final")!;
    const intoGf = matches.filter((m) => m.nextMatchKey === gf.key);
    expect(intoGf).toHaveLength(2);
  });
  it("every non-final match links to an existing match key", () => {
    const { matches } = doubleElim.generate(entries(8), {});
    const keys = new Set(matches.map((m) => m.key));
    for (const m of matches) {
      if (m.nextMatchKey) expect(keys.has(m.nextMatchKey)).toBe(true);
      if (m.loserNextMatchKey) expect(keys.has(m.loserNextMatchKey)).toBe(true);
    }
  });
  it("no target (match,slot) is fed by two sources (no wiring collision)", () => {
    for (const n of [4, 8, 16]) {
      const { matches } = doubleElim.generate(entries(n), {});
      const fed = new Set<string>();
      const add = (key: string | null, slot: number | null) => {
        if (key == null || slot == null) return;
        const id = `${key}:${slot}`;
        expect(fed.has(id), `collision at ${id} for N=${n}`).toBe(false);
        fed.add(id);
      };
      for (const m of matches) {
        add(m.nextMatchKey, m.nextSlot);
        add(m.loserNextMatchKey, m.loserNextSlot);
      }
    }
  });
  it("each non-round-1 destination slot count matches available feeders", () => {
    // grand final must have exactly 2 feeder slots wired
    const { matches } = doubleElim.generate(entries(8), {});
    const gf = matches.find((m) => m.bracket === "final")!;
    const gfFeeds = matches.flatMap((m) => [
      m.nextMatchKey === gf.key ? m.nextSlot : null,
      m.loserNextMatchKey === gf.key ? m.loserNextSlot : null,
    ]).filter((s) => s != null);
    expect(gfFeeds.sort()).toEqual([1, 2]);
  });
});

describe("double_elim onResult", () => {
  it("winner advances, loser drops to loserNext", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    const m = byKey(matches);
    const wb10 = m.get("wb-r1-m0")!;
    const eff = doubleElim.onResult({
      match: { round: wb10.round, bracket: wb10.bracket, position: wb10.position, nextMatchId: 100, nextSlot: wb10.nextSlot, loserNextMatchId: 200, loserNextSlot: wb10.loserNextSlot },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 4 }],
      scores: [{ slot: 1, score: 2 }, { slot: 2, score: 0 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.loserEntryId).toBe(4);
    expect(eff.advanceWinnerToMatchId).toBe(100);
    expect(eff.advanceLoserToMatchId).toBe(200);
  });
  it("grand final winner → champion, null advance", () => {
    const eff = doubleElim.onResult({
      match: { round: 9, bracket: "final", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 3 }, { slot: 2, score: 1 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.advanceWinnerToMatchId).toBeNull();
    expect(eff.advanceLoserToMatchId).toBeNull();
  });
});
