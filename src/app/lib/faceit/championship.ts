import "server-only";
import { faceitConfigured, getRosterMembers, getPlayer } from "./client";
import { buildRanking } from "./ranking";
import type { FaceitPlayer, RankingRow } from "./types";

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) {
    out.push(...(await Promise.all(items.slice(i, i + limit).map(fn))));
  }
  return out;
}

export async function getChampionshipRanking(
  championshipId: string,
  gameKey: string,
): Promise<{ rows: RankingRow[]; error?: "no-key" | "empty" }> {
  if (!faceitConfigured()) return { rows: [], error: "no-key" };
  const members = await getRosterMembers(championshipId);
  if (members.length === 0) return { rows: [], error: "empty" };
  const players = (await mapLimit(members, 5, (m) => getPlayer(m.player_id))).filter(
    (p): p is FaceitPlayer => p !== null,
  );
  const rows = buildRanking(players, gameKey);
  if (rows.length === 0) return { rows: [], error: "empty" };
  return { rows };
}
