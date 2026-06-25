import type { MatchView } from "../db/queries/matches";

export function computeReseed(orderedEntryIds: number[]): { entryId: number; seed: number }[] {
  return orderedEntryIds.map((entryId, i) => ({ entryId, seed: i + 1 }));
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
