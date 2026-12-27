/** Orele turneelor sunt ore locale din Moldova. Fără `timeZone` explicit,
 *  formatarea pe server folosește fusul mașinii: local iese corect, pe Vercel
 *  (UTC) aceleași ore apăreau cu 3 ore mai devreme. */
export const TZ = "Europe/Chisinau";

export function roFormat(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return d.toLocaleString("ro-RO", { timeZone: TZ, ...opts });
}

/** „sâmbătă, 26 decembrie, 20:00” din data ISO dintr-un email. */
export function roDateTime(iso: string): string {
  return roFormat(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

function tzOffsetMs(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hour12: false,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day") % 32, get("hour") % 24, get("minute"), get("second"));
  return asUtc - at.getTime();
}

/** `<input type="datetime-local">` trimite "2026-05-30T20:00", fără fus. `new Date(...)`
 *  pe server l-ar citi ca ora serverului (UTC pe Vercel), deci ora tastată de admin
 *  se salva cu 3h mai târziu. Aici o citim mereu ca oră de Chișinău. */
export function parseLocalInput(input: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(input)) return null;
  const naive = new Date(`${input.slice(0, 16)}:00Z`);
  if (Number.isNaN(naive.getTime())) return null;
  // A doua trecere prinde cazul în care ora cade lângă schimbarea la ora de vară.
  let guess = new Date(naive.getTime() - tzOffsetMs(naive));
  guess = new Date(naive.getTime() - tzOffsetMs(guess));
  return guess;
}

/** Inversul: valoarea pentru `<input type="datetime-local">`, în ora Moldovei. */
export function toLocalInput(d: Date | null | undefined): string {
  if (!d) return "";
  const t = new Date(d.getTime() + tzOffsetMs(d));
  return t.toISOString().slice(0, 16);
}
