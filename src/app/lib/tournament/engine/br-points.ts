import type { EngineEntry, FormatEngine, GeneratedParticipant, ResultContext, ResultEffect } from "./types";

const DEFAULT_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

function pointsForPlacement(table: number[], placement: number): number {
  return table[placement - 1] ?? 0;
}

export const brPoints: FormatEngine = {
  kind: "br_points",
  shape: "table",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const rounds = typeof params.rounds === "number" && params.rounds > 0 ? Math.floor(params.rounds) : 3;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const matches = Array.from({ length: rounds }, (_, r) => {
      const participants: GeneratedParticipant[] = sorted.map((e, i) => ({ slot: i + 1, entryId: e.entryId }));
      return {
        key: `br-r${r + 1}`, round: r + 1, roundLabel: `Lobby ${r + 1}`, bracket: "group" as const,
        position: 0, bestOf: 1, participants,
        nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
        sortOrder: (r + 1) * 1000,
      };
    });
    return { matches };
  },

  onResult(ctx: ResultContext): ResultEffect {
    const table = DEFAULT_POINTS;
    const placementBySlot = new Map(ctx.scores.map((s) => [s.slot, s.score]));
    const entryBySlot = new Map(ctx.participants.map((p) => [p.slot, p.entryId]));
    const slots = ctx.participants.map((p) => p.slot);
    let winnerEntryId: number | null = null;
    const perParticipant = slots.map((slot) => {
      const placement = placementBySlot.get(slot) ?? 0;
      const pts = placement > 0 ? pointsForPlacement(table, placement) : 0;
      const isWinner = placement === 1;
      if (isWinner) winnerEntryId = entryBySlot.get(slot) ?? null;
      return { slot, score: pts, isWinner };
    });
    return {
      winnerEntryId, loserEntryId: null, perParticipant,
      advanceWinnerToMatchId: null, advanceWinnerToSlot: null,
      advanceLoserToMatchId: null, advanceLoserToSlot: null,
    };
  },
};
