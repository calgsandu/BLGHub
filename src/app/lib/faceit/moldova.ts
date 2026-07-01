import "server-only";
import { faceitConfigured, getPlayerByNickname } from "./client";

/**
 * Curated roster of real Moldovan CS2 players on FACEIT.
 *
 * FACEIT's Data API has no "list players by country" endpoint — the country
 * ranking route 404s for cs2 and player search requires a nickname prefix. So
 * we keep a verified list of MD nicknames (each confirmed `country == "md"`
 * with live cs2 stats) and rank them live by current ELO at render time.
 *
 * `elo`/`lvl` are last-known snapshots used as a fallback when the live FACEIT
 * call is unavailable (rate limit / outage) so the ladder always renders.
 * To add a player: drop their exact FACEIT nickname here.
 */
export const MD_FACEIT_ROSTER: { nickname: string; elo: number; lvl: number }[] = [
  { nickname: "laa34p2al", elo: 3468, lvl: 10 },
  { nickname: "veXvo", elo: 2956, lvl: 10 },
  { nickname: "AbdyLb", elo: 2554, lvl: 10 },
  { nickname: "5h1zzu", elo: 2392, lvl: 10 },
  { nickname: "Abramovichi-", elo: 1996, lvl: 9 },
  { nickname: "Ahi7o", elo: 1819, lvl: 9 },
  { nickname: "airolove", elo: 1798, lvl: 9 },
  { nickname: "Aapovack", elo: 1721, lvl: 8 },
  { nickname: "Ad1er7", elo: 1633, lvl: 8 },
  { nickname: "Aerowei", elo: 1627, lvl: 8 },
  { nickname: "ACE1338", elo: 1577, lvl: 8 },
  { nickname: "Adovxd", elo: 1535, lvl: 8 },
];

export type MoldovaRankRow = {
  rank: number;
  playerId: string;
  nickname: string;
  avatar?: string;
  elo: number;
  skillLevel: number;
};

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) {
    out.push(...(await Promise.all(items.slice(i, i + limit).map(fn))));
  }
  return out;
}

/**
 * Live top-N ladder of Moldovan FACEIT players (cs2 ELO). Hydrates each roster
 * entry from the live API, falling back to the cached snapshot on failure.
 */
export async function getMoldovaRanking(limit = 10): Promise<MoldovaRankRow[]> {
  const live = faceitConfigured()
    ? await mapLimit(MD_FACEIT_ROSTER, 4, async (entry) => {
        const p = await getPlayerByNickname(entry.nickname);
        const cs2 = p?.games?.cs2;
        return { entry, p, cs2 };
      })
    : MD_FACEIT_ROSTER.map((entry) => ({ entry, p: null, cs2: undefined }));

  const rows = live.map(({ entry, p, cs2 }) => ({
    playerId: p?.player_id ?? entry.nickname,
    nickname: p?.nickname ?? entry.nickname,
    avatar: p?.avatar || undefined,
    elo: cs2?.faceit_elo ?? entry.elo,
    skillLevel: cs2?.skill_level ?? entry.lvl,
  }));

  rows.sort((a, b) => b.elo - a.elo);
  return rows.slice(0, limit).map((r, i) => ({ rank: i + 1, ...r }));
}
