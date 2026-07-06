export type FaceitCs2Stats = {
  matches: number;
  winRate: number;
  kd: number;
  hsPercent: number;
};

/** Parser pur pentru payload-ul lifetime din /players/{id}/stats/cs2 (valori string). */
export function parseCs2Stats(
  lifetime: Record<string, string> | undefined,
): FaceitCs2Stats | null {
  if (!lifetime) return null;
  const matches = Number(lifetime["Matches"]);
  if (!Number.isFinite(matches)) return null;
  return {
    matches,
    winRate: Number(lifetime["Win Rate %"]) || 0,
    kd: Number(lifetime["Average K/D Ratio"]) || 0,
    hsPercent: Number(lifetime["Average Headshots %"]) || 0,
  };
}
