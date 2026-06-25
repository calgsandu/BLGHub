import type { EngineEntry, FormatEngine, GeneratedMatch, ResultContext, ResultEffect } from "./types";

export const roundRobin: FormatEngine = {
  kind: "round_robin",
  shape: "table",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const bestOf = typeof params.bestOf === "number" && params.bestOf > 0 ? params.bestOf : 1;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const ids: (number | null)[] = sorted.map((e) => e.entryId);
    if (ids.length % 2 === 1) ids.push(null); // bye marker
    const rounds = ids.length - 1;
    const half = ids.length / 2;
    let arr = [...ids];
    const matches: GeneratedMatch[] = [];

    for (let r = 0; r < rounds; r++) {
      let pos = 0;
      for (let m = 0; m < half; m++) {
        const a = arr[m];
        const b = arr[arr.length - 1 - m];
        if (a != null && b != null) {
          matches.push({
            key: `rr-r${r + 1}-m${pos}`, round: r + 1, roundLabel: `Runda ${r + 1}`,
            bracket: "group", position: pos, bestOf,
            participants: [{ slot: 1, entryId: a }, { slot: 2, entryId: b }],
            nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
            sortOrder: (r + 1) * 1000 + pos,
          });
          pos++;
        }
      }
      // rotate: fix first, move last to second position
      arr = [arr[0], arr[arr.length - 1], ...arr.slice(1, arr.length - 1)];
    }
    return { matches };
  },

  onResult(ctx: ResultContext): ResultEffect {
    const scoreBySlot = new Map(ctx.scores.map((s) => [s.slot, s.score]));
    const entryBySlot = new Map(ctx.participants.map((p) => [p.slot, p.entryId]));
    const slots = ctx.participants.map((p) => p.slot).sort((a, b) => a - b);
    const sA = scoreBySlot.get(slots[0]) ?? 0;
    const sB = scoreBySlot.get(slots[1]) ?? 0;
    const winnerSlot = sA === sB ? null : sA > sB ? slots[0] : slots[1];
    const winnerEntryId = winnerSlot != null ? entryBySlot.get(winnerSlot) ?? null : null;
    const loserSlot = winnerSlot == null ? null : winnerSlot === slots[0] ? slots[1] : slots[0];
    const loserEntryId = loserSlot != null ? entryBySlot.get(loserSlot) ?? null : null;
    return {
      winnerEntryId, loserEntryId,
      perParticipant: slots.map((slot) => ({ slot, score: scoreBySlot.get(slot) ?? 0, isWinner: slot === winnerSlot })),
      advanceWinnerToMatchId: null, advanceWinnerToSlot: null,
      advanceLoserToMatchId: null, advanceLoserToSlot: null,
    };
  },
};
