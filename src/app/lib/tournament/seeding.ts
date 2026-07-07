/** Seed 1 = cel mai mare elo mediu; fără elo → coada listei (ordine stabilă). */
export function seedByElo(
  entries: { entryId: number; avgElo: number | null }[],
): { entryId: number; seed: number }[] {
  return entries
    .map((e, i) => ({ ...e, i }))
    .sort((a, b) => (b.avgElo ?? -1) - (a.avgElo ?? -1) || a.i - b.i)
    .map((e, idx) => ({ entryId: e.entryId, seed: idx + 1 }));
}
