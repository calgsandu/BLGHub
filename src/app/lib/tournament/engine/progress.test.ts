import { describe, expect, it } from "vitest";
import { singleElim } from "./single-elim";
import { doubleElim } from "./double-elim";
import type { FormatEngine } from "./types";
import { applyResult, isPlayed, reopen, settleByes, type BracketNode } from "./progress";

function bracket(engine: FormatEngine, participants: number): BracketNode[] {
  const { matches } = engine.generate(
    Array.from({ length: participants }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` })), {},
  );
  const id = (key: string | null) => (key ? matches.findIndex((m) => m.key === key) + 1 : null);
  const nodes: BracketNode[] = matches.map((m, i) => ({
    id: i + 1, round: m.round, bracket: m.bracket, status: "pending", winnerEntryId: null,
    nextMatchId: id(m.nextMatchKey), nextSlot: m.nextSlot,
    loserNextMatchId: id(m.loserNextMatchKey), loserNextSlot: m.loserNextSlot,
    slots: m.participants.map((p) => ({ ...p, score: null, isWinner: false })),
  }));
  settleByes(nodes);
  return nodes;
}

const nextMatch = (nodes: BracketNode[]) => nodes.find((n) => n.status !== "done" && n.slots.every((s) => s.entryId !== null));

const win = (nodes: BracketNode[], match: BracketNode, slot: number) => applyResult(nodes, match.id, [
  { slot: 1, score: slot === 1 ? 2 : 0, isWinner: slot === 1 },
  { slot: 2, score: slot === 2 ? 2 : 0, isWinner: slot === 2 },
]);

describe("bracket progress", () => {
  // Orice număr de participanți, nu doar puterile lui doi: un „bye” nu are învins, iar
  // locul lui din losers bracket nu trebuie să țină turneul pe loc.
  it.each([
    ["single_elim", singleElim, (n: number) => n - 1],
    ["double_elim", doubleElim, (n: number) => 2 * n - 2],
  ] as const)("%s is played to the end with 2 to 33 participants", (_, engine, expected) => {
    for (let n = 2; n <= 33; n++) {
      const nodes = bracket(engine, n);
      let played = 0;
      for (let m = nextMatch(nodes); m; m = nextMatch(nodes)) win(nodes, m, played++ % 3 === 0 ? 2 : 1);
      expect(played, `${n} participants`).toBe(expected(n));
      expect(nodes.every((m) => m.status === "done"), `${n} participants`).toBe(true);
      expect(nodes.find((m) => m.bracket === "final" && m.nextMatchId === null)?.winnerEntryId).not.toBeNull();
    }
  });

  it("takes a wrong result back, together with the byes it had caused", () => {
    const nodes = bracket(doubleElim, 5);
    const start = structuredClone(nodes);
    const match = nextMatch(nodes)!;
    win(nodes, match, 2);
    expect(reopen(nodes, match.id)).toBeNull();
    // Scorul rămâne la vedere, ca să fie corectat; restul arată ca înainte.
    for (const s of match.slots) s.score = null;
    expect(nodes).toEqual(start);
  });

  it("refuses to change a result once the next match has started", () => {
    const nodes = bracket(singleElim, 4);
    const [a, b] = nodes;
    win(nodes, a, 1);
    win(nodes, b, 1);
    const final = nextMatch(nodes)!;
    final.status = "live";
    expect(reopen(nodes, a.id)).toMatch(/a început deja/);
    expect(isPlayed(final)).toBe(true);
  });

  it("does not count a walkover as a played match", () => {
    expect(bracket(singleElim, 3).some(isPlayed)).toBe(false);
  });
});
