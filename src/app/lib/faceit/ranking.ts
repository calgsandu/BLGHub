import type { FaceitPlayer, RankingRow } from "./types";

export function buildRanking(players: FaceitPlayer[], gameKey: string): RankingRow[] {
  const rows: Omit<RankingRow, "rank">[] = [];
  for (const pl of players) {
    const g = pl.games?.[gameKey];
    if (!g) continue;
    rows.push({
      playerId: pl.player_id,
      nickname: pl.nickname,
      avatar: pl.avatar,
      country: pl.country,
      elo: g.faceit_elo ?? 0,
      skillLevel: g.skill_level ?? 0,
    });
  }
  rows.sort((a, b) => b.elo - a.elo);
  return rows.map((row, i) => ({ ...row, rank: i + 1 }));
}
