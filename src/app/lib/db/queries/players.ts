import { and, desc, eq, ilike, isNotNull, or } from "drizzle-orm";
import { db, safe } from "../index";
import {
  games, playerRankingPoints, players, teamMembers, teams, tournamentEntries, tournaments,
} from "../schema";
import type { Player } from "../schema";

export async function getPlayers(): Promise<Player[]> {
  return safe(db.select().from(players).orderBy(players.name), []);
}

export async function getPlayerById(id: number): Promise<Player | undefined> {
  const [row] = await db.select().from(players).where(eq(players.id, id));
  return row;
}

/** Jucători cu slug (backfill garantează slug pentru toți), opțional filtrați după nume/gamertag. */
export async function getPublicPlayers(search?: string): Promise<Player[]> {
  const base = isNotNull(players.slug);
  const q = search?.trim();
  const where = q
    ? and(base, or(ilike(players.name, `%${q}%`), ilike(players.gamertag, `%${q}%`)))
    : base;
  return safe(
    db.select().from(players).where(where).orderBy(desc(players.faceitElo), players.name).limit(60),
    [],
  );
}

export async function getPlayerBySlug(slug: string): Promise<Player | undefined> {
  const [row] = await db.select().from(players).where(eq(players.slug, slug));
  return row;
}

export type PlayerTeamView = { id: number; name: string; tag: string | null; role: string };

export async function getPlayerTeams(playerId: number): Promise<PlayerTeamView[]> {
  return db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, role: teamMembers.role })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "active")));
}

export type PlayerTournamentView = {
  id: number;
  name: string;
  slug: string;
  startsAt: Date | null;
  gameShort: string;
  won: boolean;
};

/** Turneele în care jucătorul a avut entry (solo sau prin echipă). */
export async function getPlayerTournaments(playerId: number): Promise<PlayerTournamentView[]> {
  const solo = await db
    .select({
      id: tournaments.id, name: tournaments.name, slug: tournaments.slug,
      startsAt: tournaments.startsAt, gameShort: games.short,
      winnerPlayerId: tournaments.winnerPlayerId, winnerTeamId: tournaments.winnerTeamId,
      teamId: tournamentEntries.teamId,
    })
    .from(tournamentEntries)
    .innerJoin(tournaments, eq(tournamentEntries.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .where(eq(tournamentEntries.playerId, playerId));

  const viaTeam = await db
    .select({
      id: tournaments.id, name: tournaments.name, slug: tournaments.slug,
      startsAt: tournaments.startsAt, gameShort: games.short,
      winnerPlayerId: tournaments.winnerPlayerId, winnerTeamId: tournaments.winnerTeamId,
      teamId: tournamentEntries.teamId,
    })
    .from(teamMembers)
    .innerJoin(tournamentEntries, eq(teamMembers.teamId, tournamentEntries.teamId))
    .innerJoin(tournaments, eq(tournamentEntries.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "active")));

  const seen = new Map<number, PlayerTournamentView>();
  for (const r of [...solo, ...viaTeam]) {
    seen.set(r.id, {
      id: r.id, name: r.name, slug: r.slug, startsAt: r.startsAt, gameShort: r.gameShort,
      won: r.winnerPlayerId === playerId || (!!r.teamId && r.winnerTeamId === r.teamId),
    });
  }
  return [...seen.values()].sort((a, b) => (b.startsAt?.getTime() ?? 0) - (a.startsAt?.getTime() ?? 0));
}

export async function getPlayerPoints(playerId: number): Promise<number> {
  const rows = await db
    .select({ points: playerRankingPoints.points })
    .from(playerRankingPoints)
    .where(eq(playerRankingPoints.playerId, playerId));
  return rows.reduce((s, r) => s + r.points, 0);
}
