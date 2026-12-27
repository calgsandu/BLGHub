import type { EngineEntry, FormatEngine, GeneratedMatch, GeneratedParticipant, ResultContext, ResultEffect } from "./types";

function seedOrder(size: number): number[] {
  let pls = [1, 2];
  const rounds = Math.log2(size);
  for (let r = 1; r < rounds; r++) {
    const sum = pls.length * 2 + 1;
    const out: number[] = [];
    for (const p of pls) { out.push(p); out.push(sum - p); }
    pls = out;
  }
  return pls;
}
function nextPowerOfTwo(n: number): number { let s = 2; while (s < n) s *= 2; return s; }
function wbLabel(matchesInRound: number, round: number): string {
  if (matchesInRound === 1) return "WB Finală";
  if (matchesInRound === 2) return "WB Semifinale";
  if (matchesInRound === 4) return "WB Sferturi";
  if (matchesInRound === 8) return "WB Optimi";
  return `WB Runda ${round}`;
}

export const doubleElim: FormatEngine = {
  kind: "double_elim",
  shape: "tree",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const bestOf = typeof params.bestOf === "number" && params.bestOf > 0 ? params.bestOf : 1;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const count = sorted.length;
    const size = Math.max(2, nextPowerOfTwo(count));
    const order = seedOrder(size);
    const entryForSeed = (seedNo: number): number | null => (seedNo <= count ? sorted[seedNo - 1].entryId : null);
    const k = Math.log2(size);
    const lbRounds = 2 * (k - 1);

    const wbKey = (r: number, p: number) => `wb-r${r}-m${p}`;
    const lbKey = (j: number, p: number) => `lb-r${j}-m${p}`;
    const gfKey = "gf";
    const matches: GeneratedMatch[] = [];

    function wbLoserTarget(r: number, p: number): { key: string; slot: number } {
      if (lbRounds === 0) return { key: gfKey, slot: 2 }; // 2 participanți: nu există losers bracket
      if (r === 1) return { key: lbKey(1, Math.floor(p / 2)), slot: (p % 2) + 1 };
      return { key: lbKey(2 * (r - 1), p), slot: 2 };
    }

    // Winners bracket
    for (let r = 1; r <= k; r++) {
      const mir = size / 2 ** r;
      for (let p = 0; p < mir; p++) {
        const participants: GeneratedParticipant[] = r === 1
          ? [{ slot: 1, entryId: entryForSeed(order[p * 2]) }, { slot: 2, entryId: entryForSeed(order[p * 2 + 1]) }]
          : [{ slot: 1, entryId: null }, { slot: 2, entryId: null }];
        const isWbFinal = r === k;
        const lt = wbLoserTarget(r, p);
        matches.push({
          key: wbKey(r, p), round: r, roundLabel: wbLabel(mir, r), bracket: "winners",
          position: p, bestOf, participants,
          nextMatchKey: isWbFinal ? gfKey : wbKey(r + 1, Math.floor(p / 2)),
          nextSlot: isWbFinal ? 1 : (p % 2) + 1,
          loserNextMatchKey: lt.key, loserNextSlot: lt.slot,
          sortOrder: r * 1000 + p,
        });
      }
    }

    // Losers bracket
    for (let j = 1; j <= lbRounds; j++) {
      const pair = Math.ceil(j / 2);
      const isMajor = j % 2 === 0;
      const mij = 2 ** (k - 1 - pair);
      for (let p = 0; p < mij; p++) {
        const isLastLb = j === lbRounds;
        let nextMatchKey: string, nextSlot: number;
        if (isLastLb) { nextMatchKey = gfKey; nextSlot = 2; }
        else if (isMajor) { nextMatchKey = lbKey(j + 1, Math.floor(p / 2)); nextSlot = (p % 2) + 1; }
        else { nextMatchKey = lbKey(j + 1, p); nextSlot = 1; }
        matches.push({
          key: lbKey(j, p), round: k + j, roundLabel: `LB Runda ${j}`, bracket: "losers",
          position: p, bestOf,
          participants: [{ slot: 1, entryId: null }, { slot: 2, entryId: null }],
          nextMatchKey, nextSlot, loserNextMatchKey: null, loserNextSlot: null,
          sortOrder: (k + j) * 1000 + p,
        });
      }
    }

    // Grand final
    matches.push({
      key: gfKey, round: k + lbRounds + 1, roundLabel: "Marea Finală", bracket: "final",
      position: 0, bestOf,
      participants: [{ slot: 1, entryId: null }, { slot: 2, entryId: null }],
      nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
      sortOrder: (k + lbRounds + 1) * 1000,
    });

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
      winnerEntryId, loserEntryId,
      perParticipant: slots.map((slot) => ({ slot, score: scoreBySlot.get(slot) ?? 0, isWinner: slot === winnerSlot })),
      advanceWinnerToMatchId: ctx.match.nextMatchId,
      advanceWinnerToSlot: ctx.match.nextSlot,
      advanceLoserToMatchId: ctx.match.loserNextMatchId,
      advanceLoserToSlot: ctx.match.loserNextSlot,
    };
  },
};
