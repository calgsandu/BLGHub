import { eq, and, sql, desc, isNotNull } from "drizzle-orm";
import { db, safe } from "../index";
import { playerRankingPoints, players, games } from "../schema";
import { eloBonus } from "../../ranking/points";

export type PlayerRankingRow = {
  rank: number;
  playerId: number;
  slug: string | null;
  name: string;
  gamertag: string | null;
  avatarUrl: string | null;
  avatarConfig: unknown;
  country: string | null;
  faceitElo: number | null;
  faceitSkillLevel: number | null;
  totalPoints: number;
  events: number;
};

/**
 * Aggregated player ladder: sum of BLG ranking points per player, optionally
 * scoped to a single game by slug. Ordered by points desc.
 */
export async function getPlayerRanking(gameSlug?: string): Promise<PlayerRankingRow[]> {
  return safe(fetchPlayerRanking(gameSlug), []);
}
async function fetchPlayerRanking(gameSlug?: string): Promise<PlayerRankingRow[]> {
  const totalPoints = sql<number>`coalesce(sum(${playerRankingPoints.points}), 0)`.mapWith(Number);
  const events = sql<number>`count(distinct ${playerRankingPoints.tournamentId})`.mapWith(Number);

  const rows = await db
    .select({
      playerId: players.id,
      slug: players.slug,
      name: players.name,
      gamertag: players.gamertag,
      avatarUrl: players.avatarUrl,
      avatarConfig: players.avatarConfig,
      country: players.country,
      faceitElo: players.faceitElo,
      faceitSkillLevel: players.faceitSkillLevel,
      totalPoints,
      events,
    })
    .from(playerRankingPoints)
    .innerJoin(players, eq(playerRankingPoints.playerId, players.id))
    .innerJoin(games, eq(playerRankingPoints.gameId, games.id))
    .where(gameSlug ? eq(games.slug, gameSlug) : undefined)
    .groupBy(players.id)
    .orderBy(desc(totalPoints));

  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

export type BlgIndexRow = {
  rank: number;
  playerId: number;
  slug: string | null;
  avatarUrl: string | null;
  avatarConfig: unknown;
  name: string;
  gamertag: string | null;
  country: string | null;
  faceitElo: number;
  faceitSkillLevel: number | null;
  totalPoints: number;
  events: number;
  index: number;
};

/**
 * Combined ladder for players who BOTH played a BLG tournament (in `gameSlug`)
 * AND have a cached FACEIT ELO. index = sum(BLG points) + eloBonus(elo).
 */
export async function getBlgIndexRanking(gameSlug = "cs2", limit = 10): Promise<BlgIndexRow[]> {
  return safe(fetchBlgIndexRanking(gameSlug, limit), []);
}
async function fetchBlgIndexRanking(gameSlug: string, limit: number): Promise<BlgIndexRow[]> {
  const totalPoints = sql<number>`coalesce(sum(${playerRankingPoints.points}), 0)`.mapWith(Number);
  const events = sql<number>`count(distinct ${playerRankingPoints.tournamentId})`.mapWith(Number);

  const rows = await db
    .select({
      playerId: players.id,
      slug: players.slug,
      avatarUrl: players.avatarUrl,
      avatarConfig: players.avatarConfig,
      name: players.name,
      gamertag: players.gamertag,
      country: players.country,
      faceitElo: players.faceitElo,
      faceitSkillLevel: players.faceitSkillLevel,
      totalPoints,
      events,
    })
    .from(playerRankingPoints)
    .innerJoin(players, eq(playerRankingPoints.playerId, players.id))
    .innerJoin(games, eq(playerRankingPoints.gameId, games.id))
    .where(and(eq(games.slug, gameSlug), isNotNull(players.faceitElo)))
    .groupBy(players.id);

  return rows
    .map((r) => {
      const elo = r.faceitElo ?? 0;
      return { ...r, faceitElo: elo, index: r.totalPoints + eloBonus(elo) };
    })
    .sort((a, b) => b.index - a.index || b.totalPoints - a.totalPoints)
    .slice(0, limit)
    .map((r, i) => ({ rank: i + 1, ...r }));
}

export type FaceitRankingRow = {
  rank: number;
  playerId: number;
  name: string;
  gamertag: string | null;
  country: string | null;
  faceitElo: number;
  faceitSkillLevel: number | null;
};

/**
 * Fallback ladder used before any BLG points exist: DB players that have a
 * cached FACEIT ELO, ordered by ELO desc. Populated via the per-player /
 * bulk "Sync FACEIT" admin actions.
 */
export async function getFaceitFallbackRanking(): Promise<FaceitRankingRow[]> {
  return safe(fetchFaceitFallbackRanking(), []);
}
async function fetchFaceitFallbackRanking(): Promise<FaceitRankingRow[]> {
  const rows = await db
    .select({
      playerId: players.id,
      name: players.name,
      gamertag: players.gamertag,
      country: players.country,
      faceitElo: players.faceitElo,
      faceitSkillLevel: players.faceitSkillLevel,
    })
    .from(players)
    .where(isNotNull(players.faceitElo))
    .orderBy(desc(players.faceitElo));

  return rows.map((r, i) => ({ rank: i + 1, ...r, faceitElo: r.faceitElo ?? 0 }));
}
