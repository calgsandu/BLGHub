import type { PlayerStat } from "../team";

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

/** Bara e relativă la un interval realist de CS2, nu la 0-max (altfel toate
 *  barele arată la fel). Ex: K/D 1.10 → 50%, nu 69%. */
function meter(value: number, min: number, max: number): string {
  const pct = ((value - min) / (max - min)) * 100;
  return `${Math.round(Math.min(100, Math.max(4, pct)))}%`;
}

/** Stats FACEIT live → barele de pe spatele cardului din /echipa. */
export function toPlayerStats(
  elo: number | undefined,
  skillLevel: number | undefined,
  s: FaceitCs2Stats | null,
): PlayerStat[] {
  const out: PlayerStat[] = [];
  if (elo) {
    out.push({
      label: skillLevel ? `Elo · lvl ${skillLevel}` : "Elo",
      value: String(elo),
      meter: meter(elo, 800, 3200),
    });
  }
  if (s && s.matches > 0) {
    out.push({ label: "K/D", value: s.kd.toFixed(2), meter: meter(s.kd, 0.7, 1.5) });
    out.push({ label: "HS", value: `${Math.round(s.hsPercent)}%`, meter: meter(s.hsPercent, 20, 65) });
    out.push({ label: `Win · ${s.matches} meciuri`, value: `${Math.round(s.winRate)}%`, meter: meter(s.winRate, 35, 65) });
  }
  return out;
}
