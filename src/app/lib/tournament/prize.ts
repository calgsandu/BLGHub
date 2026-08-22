/** Admin-ul tastează liber în câmpul „Fond premii”: „5000”, „3500”, „5 000 lei”.
 *  Afișarea le aduce la aceeași formă („5 000 lei”); orice text care nu e doar
 *  cifre (ex. „2 500 lei + trofeu”) rămâne neatins. */
export function formatPrize(prize: string | null | undefined, fallback = "—"): string {
  const raw = prize?.trim();
  if (!raw) return fallback;
  const digits = raw.replace(/[\s ]/g, "");
  if (!/^\d+$/.test(digits)) return raw;
  return `${digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ")} lei`;
}
