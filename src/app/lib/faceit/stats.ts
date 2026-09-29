import type { PlayerStat } from "../team";

export type FaceitCs2Stats = {
  matches: number;
  winRate: number;
  kd: number;
  hsPercent: number;
  wins?: number;
  streak?: number;
  longestStreak?: number;
  /** Ultimele meciuri, cel mai vechi primul (true = victorie). */
  recent?: boolean[];
};

const num = (v: unknown): number | undefined => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) ? n : undefined;
};

/** Parser pur pentru payload-ul lifetime din /players/{id}/stats/cs2 (valori string,
 *  „Recent Results” e un array de "1"/"0", cel mai recent ultimul). */
export function parseCs2Stats(
  lifetime: Record<string, unknown> | undefined,
): FaceitCs2Stats | null {
  if (!lifetime) return null;
  const matches = Number(lifetime["Matches"]);
  if (!Number.isFinite(matches)) return null;
  const recentRaw = lifetime["Recent Results"];
  return {
    matches,
    winRate: Number(lifetime["Win Rate %"]) || 0,
    kd: Number(lifetime["Average K/D Ratio"]) || 0,
    hsPercent: Number(lifetime["Average Headshots %"]) || 0,
    wins: num(lifetime["Wins"]),
    streak: num(lifetime["Current Win Streak"]),
    longestStreak: num(lifetime["Longest Win Streak"]),
    recent: Array.isArray(recentRaw) ? recentRaw.map((r) => String(r) === "1") : undefined,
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
      label: skillLevel ? `Elo lvl ${skillLevel}` : "Elo",
      value: String(elo),
      meter: meter(elo, 800, 3200),
    });
  }
  if (s && s.matches > 0) {
    out.push({ label: "K/D", value: s.kd.toFixed(2), meter: meter(s.kd, 0.7, 1.5) });
    out.push({ label: "HS", value: `${Math.round(s.hsPercent)}%`, meter: meter(s.hsPercent, 20, 65) });
    out.push({ label: `Win, ${s.matches} meciuri`, value: `${Math.round(s.winRate)}%`, meter: meter(s.winRate, 35, 65) });
  }
  return out;
}
