/**
 * Where to send the user after login/signup. Only same-site paths pass: "//evil.com"
 * and "/\evil.com" are protocol-relative in browsers, so they'd be an open redirect.
 */
export function safeNext(value: unknown, fallback = "/cont"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
