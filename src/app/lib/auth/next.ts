/**
 * Where to send the user after login/signup. Only same-site paths pass. Parsed the
 * way a browser does it, because browsers also accept "//evil.com", "/\evil.com"
 * and "/<tab>/evil.com" as another host, so a check on the first characters alone
 * leaves an open redirect.
 */
export function safeNext(value: unknown, fallback = "/cont"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  const base = "http://same-site.invalid";
  let url: URL;
  try { url = new URL(value, base); } catch { return fallback; }
  if (url.origin !== base) return fallback;
  const path = url.pathname + url.search + url.hash;
  return path.startsWith("//") ? fallback : path;
}
