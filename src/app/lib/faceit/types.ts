export type FaceitGameStats = { faceit_elo: number; skill_level: number };

export type FaceitPlayer = {
  player_id: string;
  nickname: string;
  avatar?: string;
  country?: string;
  games?: Record<string, FaceitGameStats>;
};

export type RankingRow = {
  rank: number;
  playerId: string;
  nickname: string;
  avatar?: string;
  country?: string;
  elo: number;
  skillLevel: number;
};
