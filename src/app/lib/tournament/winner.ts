import type { PodiumEntry } from "../db/schema";

/** Câștigătorul unui turneu vechi e doar un nume în podium: oamenii care n-au
 *  cont pe site nu au rând în `players`, ca să nu se ciocnească cu contul pe
 *  care și-l fac mai târziu. Rândul din `players` (sau echipa) bate podium-ul
 *  când există. */
export function tournamentWinner(
  winnerPlayer: string | null | undefined,
  winnerTeam: string | null | undefined,
  podium: PodiumEntry[] | null | undefined,
): string | null {
  return winnerPlayer ?? winnerTeam ?? podium?.find((p) => p.place === 1)?.name ?? null;
}
