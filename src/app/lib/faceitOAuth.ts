import "server-only";
import { createHash, randomBytes } from "node:crypto";

// FACEIT Connect (OAuth2 + OpenID, Authorization Code Flow with PKCE).
const AUTHORIZE = "https://accounts.faceit.com";
const TOKEN = "https://api.faceit.com/auth/v1/oauth/token";
const USERINFO = "https://api.faceit.com/auth/v1/resources/userinfo";

export function faceitOAuthConfigured(): boolean {
  return !!(process.env.FACEIT_OAUTH_CLIENT_ID && process.env.FACEIT_OAUTH_CLIENT_SECRET);
}

function debugFaceitOAuth(event: string, data: Record<string, unknown>): void {
  if (process.env.FACEIT_OAUTH_DEBUG !== "1") return;
  console.warn("[faceit-oauth]", event, data);
}

export function oauthOrigin(requestOrigin: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return requestOrigin;

  try {
    return new URL(configured).origin;
  } catch {
    return requestOrigin;
  }
}

export function redirectUri(origin: string): string {
  return `${origin}/api/faceit/callback`;
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** PKCE: verifier random + challenge = base64url(sha256(verifier)). */
export function makePkce(): { verifier: string; challenge: string } {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  return { verifier, challenge };
}

export function authorizeUrl(origin: string, state: string, challenge: string): string {
  const p = new URLSearchParams({
    response_type: "code",
    client_id: process.env.FACEIT_OAUTH_CLIENT_ID!,
    redirect_uri: redirectUri(origin),
    scope: "openid profile email",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    redirect_popup: "true",
  });
  return `${AUTHORIZE}?${p}`;
}

export async function exchangeCode(
  origin: string,
  code: string,
  verifier: string,
): Promise<string | null> {
  const basic = Buffer.from(
    `${process.env.FACEIT_OAUTH_CLIENT_ID}:${process.env.FACEIT_OAUTH_CLIENT_SECRET}`,
  ).toString("base64");
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basic}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(origin),
      code_verifier: verifier,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    debugFaceitOAuth("token_exchange_failed", {
      status: res.status,
      statusText: res.statusText,
      body: body.slice(0, 500),
    });
    return null;
  }
  const data = (await res.json()) as { access_token?: string };
  return data.access_token ?? null;
}

export type FaceitUserInfo = { guid: string; nickname: string };

export async function fetchUserInfo(accessToken: string): Promise<FaceitUserInfo | null> {
  const res = await fetch(USERINFO, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    debugFaceitOAuth("userinfo_failed", {
      status: res.status,
      statusText: res.statusText,
      body: body.slice(0, 500),
    });
    return null;
  }
  const d = (await res.json()) as { guid?: string; sub?: string; nickname?: string; preferred_username?: string };
  const guid = d.guid ?? d.sub;
  if (!guid) return null;
  return { guid, nickname: d.nickname ?? d.preferred_username ?? "" };
}
