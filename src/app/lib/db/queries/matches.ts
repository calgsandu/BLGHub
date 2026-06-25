import { eq, asc } from "drizzle-orm";
import { db } from "../index";
import { matches, matchParticipants, tournamentEntries, players, teams } from "../schema";

export type MatchParticipantView = {
  slot: number;
  entryId: number | null;
  name: string | null;
  score: number | null;
  placement: number | null;
  points: number | null;
  isWinner: boolean;
};

export type MatchView = {
  id: number;
  round: number;
  roundLabel: string | null;
  bracket: "winners" | "losers" | "group" | "final";
  position: number;
  bestOf: number;
  status: "pending" | "live" | "done";
  streamUrl: string | null;
  nextMatchId: number | null;
  participants: MatchParticipantView[];
};

/** All matches of a tournament with participant display names, ordered for rendering. */
export async function getMatchesForTournament(tournamentId: number): Promise<MatchView[]> {
  const rows = await db
    .select({
      matchId: matches.id,
      round: matches.round,
      roundLabel: matches.roundLabel,
      bracket: matches.bracket,
      position: matches.position,
      bestOf: matches.bestOf,
      status: matches.status,
      streamUrl: matches.streamUrl,
      nextMatchId: matches.nextMatchId,
      slot: matchParticipants.slot,
      entryId: matchParticipants.entryId,
      score: matchParticipants.score,
      placement: matchParticipants.placement,
      points: matchParticipants.points,
      isWinner: matchParticipants.isWinner,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(matches)
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(matches.tournamentId, tournamentId))
    .orderBy(asc(matches.sortOrder), asc(matchParticipants.slot));

  const byId = new Map<number, MatchView>();
  for (const r of rows) {
    let m = byId.get(r.matchId);
    if (!m) {
      m = {
        id: r.matchId, round: r.round, roundLabel: r.roundLabel, bracket: r.bracket,
        position: r.position, bestOf: r.bestOf, status: r.status, streamUrl: r.streamUrl,
        nextMatchId: r.nextMatchId, participants: [],
      };
      byId.set(r.matchId, m);
    }
    if (r.slot != null) {
      m.participants.push({
        slot: r.slot, entryId: r.entryId, name: r.playerName ?? r.teamName ?? null,
        score: r.score, placement: r.placement ?? null, points: r.points ?? null,
        isWinner: r.isWinner ?? false,
      });
    }
  }
  return [...byId.values()];
}

export async function countMatches(tournamentId: number): Promise<number> {
  const rows = await db.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, tournamentId));
  return rows.length;
}
