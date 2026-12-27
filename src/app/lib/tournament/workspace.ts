import type { MatchView } from "../db/queries/matches";

export function computeReseed(orderedEntryIds: number[]): { entryId: number; seed: number }[] {
  return orderedEntryIds.map((entryId, i) => ({ entryId, seed: i + 1 }));
}

export type BracketSlotRef = { matchId: number; slot: number };
export type BracketSlotAssignment = BracketSlotRef & { entryId: number | null };

export function validateSlotAssignments(
  slots: BracketSlotRef[],
  assignments: BracketSlotAssignment[],
  registeredEntryIds: number[],
): { ok: true } | { ok: false; error: string } {
  const slotKeys = new Set(slots.map((s) => `${s.matchId}:${s.slot}`));
  const registered = new Set(registeredEntryIds);
  const used = new Set<number>();

  for (const assignment of assignments) {
    if (!slotKeys.has(`${assignment.matchId}:${assignment.slot}`)) {
      return { ok: false, error: "Slot invalid pentru acest bracket." };
    }
    if (assignment.entryId == null) continue;
    if (!registered.has(assignment.entryId)) {
      return { ok: false, error: "Participant invalid pentru acest turneu." };
    }
    if (used.has(assignment.entryId)) {
      return { ok: false, error: "Participantul este deja așezat în bracket." };
    }
    used.add(assignment.entryId);
  }

  return { ok: true };
}

export function computeRandomSlotAssignments(
  entryIds: number[],
  slots: BracketSlotRef[],
  random: () => number = Math.random,
): BracketSlotAssignment[] {
  const shuffle = <T,>(items: T[]): T[] => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  // Întâi câte un participant în fiecare meci, apoi adversarii: altfel un meci rămâne
  // gol, iar cel de lângă el trece două runde fără să joace.
  const order = shuffle(slots).sort((a, b) => a.slot - b.slot);
  const shuffled = shuffle(entryIds);
  return order
    .map((slot, index) => ({ ...slot, entryId: shuffled[index] ?? null }))
    .sort((a, b) => a.matchId - b.matchId || a.slot - b.slot);
}

export type StandingMatch = {
  p1: string | null;
  p2: string | null;
  score1: number | null;
  score2: number | null;
  winner: string | null;
};
export type Standings = {
  champion: string | null;
  rounds: { round: number; label: string; matches: StandingMatch[] }[];
};

export function deriveStandings(matches: MatchView[]): Standings {
  if (matches.length === 0) return { champion: null, rounds: [] };

  const finalMatch = matches.find((m) => m.bracket === "final" && m.status === "done");
  const champion = finalMatch
    ? finalMatch.participants.find((p) => p.isWinner)?.name ?? null
    : null;

  const roundNums = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const rounds = roundNums.map((round) => {
    const rms = matches.filter((m) => m.round === round).sort((a, b) => a.position - b.position);
    return {
      round,
      label: rms[0]?.roundLabel ?? `Runda ${round}`,
      matches: rms.map((mt): StandingMatch => {
        const p1 = mt.participants.find((p) => p.slot === 1);
        const p2 = mt.participants.find((p) => p.slot === 2);
        const winner = mt.participants.find((p) => p.isWinner)?.name ?? null;
        return {
          p1: p1?.name ?? null, p2: p2?.name ?? null,
          score1: p1?.score ?? null, score2: p2?.score ?? null,
          winner: mt.status === "done" ? winner : null,
        };
      }),
    };
  });
  return { champion, rounds };
}
