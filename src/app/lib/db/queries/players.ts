import { and, desc, eq, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";
import { db, safe } from "../index";
import {
  games, matches, matchParticipants, playerRankingPoints, players, teamMembers,
  teams, tournamentEntries, tournaments,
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
    // Postgres pune NULL primul la DESC: fără NULLS LAST, lista începea cu jucătorii fără FACEIT.
    db.select().from(players).where(where).orderBy(sql`${players.faceitElo} desc nulls last`, players.name).limit(300),
    [],
  );
}

/**
 * Jucătorii din clasamentul FACEIT care au și profil BLG: potrivire după FACEIT id,
 * apoi după nickname (conturile importate au adesea doar nickname-ul). Cheia = FACEIT id.
 */
export async function getSlugsByFaceit(rows: { id: string; nickname: string }[]): Promise<Map<string, string>> {
  if (rows.length === 0) return new Map();
  const nicks = rows.map((r) => r.nickname.toLowerCase());
  const found = await safe(
    db
      .select({ faceitId: players.faceitId, nick: players.faceitNickname, slug: players.slug })
      .from(players)
      .where(and(
        isNotNull(players.slug),
        or(inArray(players.faceitId, rows.map((r) => r.id)), inArray(sql`lower(${players.faceitNickname})`, nicks)),
      )),
    [],
  );
  const out = new Map<string, string>();
  for (const r of rows) {
    const hit = found.find((f) => f.faceitId === r.id) ?? found.find((f) => f.nick?.toLowerCase() === r.nickname.toLowerCase());
    if (hit?.slug) out.set(r.id, hit.slug);
  }
  return out;
}

export async function getPlayerBySlug(slug: string): Promise<Player | undefined> {
  const [row] = await db.select().from(players).where(eq(players.slug, slug));
  return row;
}

export type IndexablePlayerLink = {
  slug: string;
  name: string;
  gamertag: string | null;
  faceitNickname: string | null;
};

/** Doar jucătorii indexabili (cu cel puțin un turneu jucat, la fel ca în sitemap.ts). */
export async function getIndexablePlayerLinks(): Promise<IndexablePlayerLink[]> {
  const rows = await safe(
    db
      .select({
        slug: players.slug,
        name: players.name,
        gamertag: players.gamertag,
        faceitNickname: players.faceitNickname,
      })
      .from(players)
      .where(
        and(
          isNotNull(players.slug),
          sql`(exists (select 1 from tournament_entries te where te.player_id = ${players.id})
            or exists (select 1 from team_members tm join tournament_entries te on te.team_id = tm.team_id
                       where tm.player_id = ${players.id} and tm.status = 'active'))`,
        ),
      ),
    [],
  );
  return rows.filter((r): r is IndexablePlayerLink => !!r.slug);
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

export type PlayerResultRow = {
  tournamentId: number;
  tournamentName: string;
  tournamentSlug: string;
  gameShort: string;
  placement: number;
  points: number;
};

/** Rezultate pe turneu din clasamentul BLG (plasament + puncte). */
export async function getPlayerResults(playerId: number): Promise<PlayerResultRow[]> {
  return db
    .select({
      tournamentId: playerRankingPoints.tournamentId,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      gameShort: games.short,
      placement: playerRankingPoints.placement,
      points: playerRankingPoints.points,
    })
    .from(playerRankingPoints)
    .innerJoin(tournaments, eq(playerRankingPoints.tournamentId, tournaments.id))
    .innerJoin(games, eq(playerRankingPoints.gameId, games.id))
    .where(eq(playerRankingPoints.playerId, playerId))
    .orderBy(desc(playerRankingPoints.createdAt));
}

export type PlayerMatchStats = { played: number; won: number; form: boolean[] };

/** Meciuri încheiate ale jucătorului (solo + prin echipe), formă = ultimele 10. */
export async function getPlayerMatchStats(playerId: number): Promise<PlayerMatchStats> {
  const teamRows = await db
    .select({ teamId: teamMembers.teamId })
    .from(teamMembers)
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "active")));
  const teamIds = teamRows.map((r) => r.teamId);

  const entryFilter = teamIds.length > 0
    ? or(eq(tournamentEntries.playerId, playerId), inArray(tournamentEntries.teamId, teamIds))
    : eq(tournamentEntries.playerId, playerId);

  const rows = await db
    .select({ matchId: matches.id, isWinner: matchParticipants.isWinner, createdAt: matches.createdAt })
    .from(matchParticipants)
    .innerJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(and(entryFilter, eq(matches.status, "done")))
    .orderBy(desc(matches.createdAt));

  const won = rows.filter((r) => r.isWinner).length;
  return {
    played: rows.length,
    won,
    form: rows.slice(0, 10).map((r) => r.isWinner).reverse(),
  };
}

/** Puncte BLG însumate pentru mai mulți jucători dintr-un foc (grid /jucatori). */
export async function getPointsByPlayer(playerIds: number[]): Promise<Map<number, number>> {
  if (playerIds.length === 0) return new Map();
  const rows = await db
    .select({ playerId: playerRankingPoints.playerId, points: playerRankingPoints.points })
    .from(playerRankingPoints)
    .where(inArray(playerRankingPoints.playerId, playerIds));
  const out = new Map<number, number>();
  for (const r of rows) out.set(r.playerId, (out.get(r.playerId) ?? 0) + r.points);
  return out;
}
