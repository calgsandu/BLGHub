import type { MatchView } from "../db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "../tournament/engine/standings";

/** Ranking points awarded for a final placement, before tournament-size scaling. */
export function basePoints(placement: number): number {
  if (placement <= 1) return 100;
  if (placement === 2) return 70;
  if (placement === 3) return 50;
  if (placement === 4) return 35;
  if (placement <= 8) return 20;
  if (placement <= 16) return 10;
  return 5;
}

/** Bigger tournaments are worth more. Floor of 1 so small events still award base. */
export function sizeFactor(participants: number): number {
  return Math.max(1, Math.log2(Math.max(1, participants)));
}

/** Final ranking points for a placement in a tournament of `participants` entries. */
export function awardForPlacement(placement: number, participants: number): number {
  return Math.round(basePoints(placement) * sizeFactor(participants));
}

/** FACEIT ELO contribution to the combined BLG Index. ELO/40, floored at 0. */
export function eloBonus(elo: number): number {
  if (!Number.isFinite(elo) || elo <= 0) return 0;
  return Math.round(elo / 40);
}

/**
 * Placement (1 = champion) per entryId, derived from finished matches.
 * Table formats use standings rank; elimination formats order by how late an
 * entry was eliminated. Entries knocked out in the same round share a placement:
 * the two losing semifinalists are both 3rd, not 3rd and 4th by alphabet.
 */
export function computePlacements(matches: MatchView[], kind: string): Map<number, number> {
  const out = new Map<number, number>();
  if (matches.length === 0) return out;

  if (kind === "round_robin" || kind === "br_points") {
    const sm: StandingsMatch[] = matches.map((m) => ({
      status: m.status,
      bracket: m.bracket,
      participants: m.participants.map((p) => ({
        entryId: p.entryId, name: p.name ?? "—", score: p.score,
        placement: p.placement, points: p.points, isWinner: p.isWinner,
      })),
    }));
    const table = kind === "round_robin" ? roundRobinStandings(sm) : brPointsStandings(sm);
    for (const r of table) if (r.entryId != null) out.set(r.entryId, r.rank);
    return out;
  }

  // The champion is whoever won the final, not whoever never lost: in double
  // elimination they may come up from the losers bracket with a loss of their own.
  const champion = matches.find((m) => m.bracket === "final" && m.status === "done")
    ?.participants.find((p) => p.isWinner)?.entryId;

  // entryId → last round lost; Infinity = still standing
  const outIn = new Map<number, number>();
  for (const m of matches) {
    for (const p of m.participants) {
      if (p.entryId == null) continue;
      const known = outIn.get(p.entryId) ?? Infinity;
      const lost = m.status === "done" && !p.isWinner && p.entryId !== champion;
      outIn.set(p.entryId, lost ? Math.max(known === Infinity ? 0 : known, m.round) : known);
    }
  }
  for (const [entryId, round] of outIn) {
    out.set(entryId, 1 + [...outIn.values()].filter((other) => other > round).length);
  }
  return out;
}
