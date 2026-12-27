import { headers } from "next/headers";

/**
 * Client IP used as a rate-limit fingerprint.
 *
 * `x-forwarded-for` is an append-only chain and the *leftmost* entry is whatever
 * the caller put there, so trusting it lets anyone mint a fresh rate-limit bucket
 * per request by sending their own header. Each host has one header its own edge
 * writes: `x-nf-client-connection-ip` on Netlify, `x-vercel-forwarded-for` on
 * Vercel. The Vercel one is plain client input anywhere else, so it only counts
 * when we actually run there. Behind any other single trusted proxy the rightmost
 * `x-forwarded-for` entry is the equivalent.
 */
export async function requestIp(): Promise<string> {
  const requestHeaders = await headers();

  const trusted = requestHeaders
    .get(process.env.VERCEL ? "x-vercel-forwarded-for" : "x-nf-client-connection-ip")
    ?.trim();
  if (trusted) return trusted;

  // ponytail: last hop = the one our single proxy appended. If another proxy is
  // ever put in front, drop a fixed number of hops from the right instead.
  const chain = requestHeaders
    .get("x-forwarded-for")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean) ?? [];

  return chain.at(-1) || requestHeaders.get("x-real-ip")?.trim() || "unknown";
}
