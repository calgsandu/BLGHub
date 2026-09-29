/** ELO minim pe nivel FACEIT CS2 (index = nivel). Nivelul 10 n-are plafon. */
const LEVEL_MIN = [0, 100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001] as const;

export type LevelProgress = {
  level: number;
  /** ELO lipsă până la nivelul următor; null la nivelul 10. */
  toNext: number | null;
  /** 0–100, cât din nivelul curent e parcurs. */
  pct: number;
};

export function levelProgress(elo: number): LevelProgress {
  let level = 1;
  for (let l = 10; l >= 1; l--) {
    if (elo >= LEVEL_MIN[l]) { level = l; break; }
  }
  if (level === 10) return { level, toNext: null, pct: 100 };
  const lo = LEVEL_MIN[level];
  const hi = LEVEL_MIN[level + 1];
  const pct = Math.round(Math.min(100, Math.max(0, ((elo - lo) / (hi - lo)) * 100)));
  return { level, toNext: hi - elo, pct };
}
