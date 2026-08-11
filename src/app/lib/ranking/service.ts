import "server-only";
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import {
  tournaments, tournamentEntries, tournamentFormats, teamMembers, playerRankingPoints,
} from "../db/schema";
import { getMatchesForTournament } from "../db/queries/matches";
import { computePlacements, awardForPlacement } from "./points";

export type RecalcResult =
  | { ok: true; awarded: number }
  | { ok: false; error: string };

/**
 * Recompute BLG ranking points for one tournament: derive placements from finished
 * matches, award points scaled by field size, and replace any prior rows for this
 * tournament. Team placements award full points to every team member.
 */
export async function recalcTournamentRanking(tournamentId: number): Promise<RecalcResult> {
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!t) return { ok: false, error: "Turneu inexistent." };

  // Turneu legacy: nu acordă puncte. Ștergem și eventualele rânduri rămase din
  // perioada de dinaintea flag-ului, ca flag-ul să fie sursa de adevăr.
  if (!t.countsForRanking) {
    await db.delete(playerRankingPoints).where(eq(playerRankingPoints.tournamentId, tournamentId));
    return { ok: true, awarded: 0 };
  }

  const kind = t.formatId
    ? (await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId)))[0]?.kind ?? "single_elim"
    : "single_elim";

  const entries = await db
    .select({ id: tournamentEntries.id, playerId: tournamentEntries.playerId, teamId: tournamentEntries.teamId })
    .from(tournamentEntries)
    .where(eq(tournamentEntries.tournamentId, tournamentId));
  const participants = entries.length;

  const matches = await getMatchesForTournament(tournamentId);
  const placements = computePlacements(matches, kind);

  // Resolve the player(s) behind each entry (solo → the player, team → all members).
  const rows: { playerId: number; tournamentId: number; gameId: number; points: number; placement: number }[] = [];
  for (const e of entries) {
    const placement = placements.get(e.id);
    if (placement == null) continue;
    const points = awardForPlacement(placement, participants);
    const playerIds: number[] = [];
    if (e.playerId != null) {
      playerIds.push(e.playerId);
    } else if (e.teamId != null) {
      const members = await db
        .select({ playerId: teamMembers.playerId })
        .from(teamMembers)
        .where(eq(teamMembers.teamId, e.teamId));
      playerIds.push(...members.map((m) => m.playerId));
    }
    for (const playerId of playerIds) {
      rows.push({ playerId, tournamentId, gameId: t.gameId, points, placement });
    }
  }

  // Idempotent rewrite: drop prior rows, then insert fresh.
  await db.delete(playerRankingPoints).where(eq(playerRankingPoints.tournamentId, tournamentId));
  if (rows.length > 0) await db.insert(playerRankingPoints).values(rows);

  return { ok: true, awarded: rows.length };
}
