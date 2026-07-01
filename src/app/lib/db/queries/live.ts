import { eq, desc, asc, ne, inArray } from "drizzle-orm";
import { db, safe } from "../index";
import {
  matches, matchParticipants, tournaments, tournamentEntries, tournamentFormats,
  games, players, teams, commentary, type Commentary,
} from "../schema";
import { groupPublicBracket, type PublicBracketRow, type PublicBracketBundle } from "../../tournament/live";
export type { PublicBracketBundle } from "../../tournament/live";

export type LiveMatchView = {
  matchId: number;
  tournamentId: number;
  game: string;
  a: string;
  b: string;
  sa: number;
  sb: number;
  roundLabel: string | null;
  bracket: string;
  streamUrl: string | null;
};

export async function getLiveMatches(): Promise<LiveMatchView[]> {
  return safe(fetchLiveMatches(), []);
}
async function fetchLiveMatches(): Promise<LiveMatchView[]> {
  const rows = await db
    .select({
      matchId: matches.id,
      tournamentId: matches.tournamentId,
      roundLabel: matches.roundLabel,
      bracket: matches.bracket,
      streamUrl: matches.streamUrl,
      game: games.slug,
      slot: matchParticipants.slot,
      score: matchParticipants.score,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(matches.status, "live"))
    .orderBy(desc(matches.id), asc(matchParticipants.slot));

  const byId = new Map<number, LiveMatchView>();
  for (const r of rows) {
    let m = byId.get(r.matchId);
    if (!m) {
      m = {
        matchId: r.matchId, tournamentId: r.tournamentId, game: r.game,
        a: "TBD", b: "TBD", sa: 0, sb: 0,
        roundLabel: r.roundLabel, bracket: r.bracket, streamUrl: r.streamUrl,
      };
      byId.set(r.matchId, m);
    }
    const name = r.playerName ?? r.teamName ?? "TBD";
    if (r.slot === 1) { m.a = name; m.sa = r.score ?? 0; }
    if (r.slot === 2) { m.b = name; m.sb = r.score ?? 0; }
  }
  return [...byId.values()];
}

export async function getCommentaryForMatch(matchId: number): Promise<Commentary[]> {
  return db.select().from(commentary).where(eq(commentary.matchId, matchId)).orderBy(desc(commentary.createdAt), desc(commentary.id));
}

export async function getCommentaryForTournament(tournamentId: number): Promise<Record<number, Commentary[]>> {
  const matchRows = await db.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, tournamentId));
  const ids = matchRows.map((m) => m.id);
  const out: Record<number, Commentary[]> = {};
  if (ids.length === 0) return out;
  const rows = await db.select().from(commentary).where(inArray(commentary.matchId, ids)).orderBy(desc(commentary.createdAt), desc(commentary.id));
  for (const c of rows) {
    (out[c.matchId] ??= []).push(c);
  }
  return out;
}

export async function getPublicBrackets(): Promise<PublicBracketBundle[]> {
  return safe(fetchPublicBrackets(), []);
}
async function fetchPublicBrackets(): Promise<PublicBracketBundle[]> {
  const rows = await db
    .select({
      tournamentId: matches.tournamentId,
      game: games.slug,
      title: tournaments.name,
      format: tournamentFormats.name,
      round: matches.round,
      roundLabel: matches.roundLabel,
      position: matches.position,
      sortOrder: matches.sortOrder,
      status: matches.status,
      slot: matchParticipants.slot,
      score: matchParticipants.score,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(ne(tournaments.status, "past"))
    .orderBy(asc(matches.tournamentId), asc(matches.sortOrder));

  const mapped: PublicBracketRow[] = rows.map((r) => ({
    tournamentId: r.tournamentId,
    game: r.game,
    title: r.title,
    format: r.format ?? "",
    round: r.round,
    roundLabel: r.roundLabel,
    position: r.position,
    status: r.status,
    slot: r.slot,
    name: r.playerName ?? r.teamName ?? null,
    score: r.score,
  }));
  return groupPublicBracket(mapped);
}

export async function getBracketForTournament(tournamentId: number): Promise<PublicBracketBundle | undefined> {
  const rows = await db
    .select({
      tournamentId: matches.tournamentId, game: games.slug, title: tournaments.name,
      format: tournamentFormats.name, round: matches.round, roundLabel: matches.roundLabel,
      position: matches.position, status: matches.status, slot: matchParticipants.slot,
      score: matchParticipants.score, playerName: players.name, teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(matches.tournamentId, tournamentId))
    .orderBy(asc(matches.sortOrder));
  if (rows.length === 0) return undefined;
  const mapped: PublicBracketRow[] = rows.map((r) => ({
    tournamentId: r.tournamentId, game: r.game, title: r.title, format: r.format ?? "",
    round: r.round, roundLabel: r.roundLabel, position: r.position, status: r.status,
    slot: r.slot, name: r.playerName ?? r.teamName ?? null, score: r.score,
  }));
  return groupPublicBracket(mapped)[0];
}
