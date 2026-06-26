import type { FaceitPlayer, RankingRow } from "./types";

export function buildRanking(players: FaceitPlayer[], gameKey: string): RankingRow[] {
  return players
    .map((pl) => {
      const g = pl.games?.[gameKey];
      if (!g) return null;
      return {
        playerId: pl.player_id,
        nickname: pl.nickname,
        avatar: pl.avatar,
        country: pl.country,
        elo: g.faceit_elo ?? 0,
        skillLevel: g.skill_level ?? 0,
      };
    })
    .filter((x): x is Omit<RankingRow, "rank"> => x !== null)
    .sort((a, b) => b.elo - a.elo)
    .map((row, i) => ({ ...row, rank: i + 1 }));
}
