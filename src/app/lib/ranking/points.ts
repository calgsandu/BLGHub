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

type ElimEntry = { entryId: number; lost: boolean; lastLossRound: number; lastRound: number; wins: number; name: string };

/**
 * Placement (1 = champion) per entryId, derived from finished matches.
 * Table formats use standings rank; elimination formats order by how late an
 * entry was eliminated (champion never loses, so ranks first).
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

  // Elimination: rank by elimination round (later = better), champion first.
  const byEntry = new Map<number, ElimEntry>();
  const ensure = (entryId: number, name: string) => {
    let e = byEntry.get(entryId);
    if (!e) {
      e = { entryId, lost: false, lastLossRound: 0, lastRound: 0, wins: 0, name };
      byEntry.set(entryId, e);
    }
    return e;
  };
  for (const m of matches) {
    for (const p of m.participants) {
      if (p.entryId == null) continue;
      const e = ensure(p.entryId, p.name ?? "—");
      if (m.status === "done") {
        e.lastRound = Math.max(e.lastRound, m.round);
        if (p.isWinner) e.wins++;
        else { e.lost = true; e.lastLossRound = Math.max(e.lastLossRound, m.round); }
      }
    }
  }
  const ordered = [...byEntry.values()].sort((a, b) => {
    if (a.lost !== b.lost) return a.lost ? 1 : -1;        // survivors (champion) first
    if (b.lastLossRound !== a.lastLossRound) return b.lastLossRound - a.lastLossRound; // lost later = better
    if (b.lastRound !== a.lastRound) return b.lastRound - a.lastRound;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.name.localeCompare(b.name);
  });
  ordered.forEach((e, i) => out.set(e.entryId, i + 1));
  return out;
}
