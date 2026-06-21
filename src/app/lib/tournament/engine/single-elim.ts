import type { EngineEntry, FormatEngine, GeneratedMatch, ResultContext, ResultEffect } from "./types";

/** Canonical single-elimination seed positions for a bracket of `size` (power of two). */
function seedOrder(size: number): number[] {
  let pls = [1, 2];
  const rounds = Math.log2(size);
  for (let r = 1; r < rounds; r++) {
    const sum = pls.length * 2 + 1;
    const out: number[] = [];
    for (const p of pls) {
      out.push(p);
      out.push(sum - p);
    }
    pls = out;
  }
  return pls;
}

function nextPowerOfTwo(n: number): number {
  let size = 2;
  while (size < n) size *= 2;
  return size;
}

function roundLabel(matchesInRound: number, round: number): string {
  if (matchesInRound === 1) return "Finală";
  if (matchesInRound === 2) return "Semifinale";
  if (matchesInRound === 4) return "Sferturi";
  if (matchesInRound === 8) return "Optimi";
  if (matchesInRound === 16) return "Șaisprezecimi";
  return `Runda ${round}`;
}

export const singleElim: FormatEngine = {
  kind: "single_elim",
  shape: "tree",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const bestOf = typeof params.bestOf === "number" && params.bestOf > 0 ? params.bestOf : 1;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const count = sorted.length;
    const size = Math.max(2, nextPowerOfTwo(count));
    const order = seedOrder(size); // bracket position -> seed number (1-based)

    // seed number (1-based) -> entryId, or null (bye) when beyond the field
    const entryForSeed = (seedNo: number): number | null =>
      seedNo <= count ? sorted[seedNo - 1].entryId : null;

    const totalRounds = Math.log2(size);
    const key = (round: number, position: number) => `r${round}-m${position}`;
    const matches: GeneratedMatch[] = [];

    for (let round = 1; round <= totalRounds; round++) {
      const matchesInRound = size / 2 ** round;
      const isFinal = matchesInRound === 1;
      for (let position = 0; position < matchesInRound; position++) {
        let participants;
        if (round === 1) {
          participants = [
            { slot: 1, entryId: entryForSeed(order[position * 2]) },
            { slot: 2, entryId: entryForSeed(order[position * 2 + 1]) },
          ];
        } else {
          participants = [
            { slot: 1, entryId: null },
            { slot: 2, entryId: null },
          ];
        }
        const nextMatchKey = isFinal ? null : key(round + 1, Math.floor(position / 2));
        const nextSlot = isFinal ? null : (position % 2) + 1;
        matches.push({
          key: key(round, position),
          round,
          roundLabel: roundLabel(matchesInRound, round),
          bracket: isFinal ? "final" : "winners",
          position,
          bestOf,
          participants,
          nextMatchKey,
          nextSlot,
          loserNextMatchKey: null,
          loserNextSlot: null,
          sortOrder: round * 1000 + position,
        });
      }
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
    const loserSlot = winnerSlot == null ? null : winnerSlot === slots[0] ? slots[1] : slots[0];

    const winnerEntryId = winnerSlot != null ? entryBySlot.get(winnerSlot) ?? null : null;
    const loserEntryId = loserSlot != null ? entryBySlot.get(loserSlot) ?? null : null;

    return {
      winnerEntryId,
      loserEntryId,
      perParticipant: slots.map((slot) => ({
        slot,
        score: scoreBySlot.get(slot) ?? 0,
        isWinner: slot === winnerSlot,
      })),
      advanceWinnerToMatchId: ctx.match.nextMatchId,
      advanceWinnerToSlot: ctx.match.nextSlot,
      advanceLoserToMatchId: null,
      advanceLoserToSlot: null,
    };
  },
};
