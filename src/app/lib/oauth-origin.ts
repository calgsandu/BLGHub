/**
 * The origin OAuth redirect URIs are built from — shared by FACEIT and Discord.
 *
 * It cannot be the request origin. Every `vercel deploy` mints a second hostname
 * (`blghub-<hash>-…vercel.app`) that serves production alongside the alias, and a
 * request arriving there would produce a redirect URI that is impossible to
 * pre-register with the provider. NEXT_PUBLIC_SITE_URL pins one canonical origin,
 * so exactly one URI per provider needs registering.
 *
 * Falls back to the request origin when unset, which is what local dev wants.
 */
export function oauthOrigin(requestOrigin: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return requestOrigin;

  try {
    return new URL(configured).origin;
  } catch {
    return requestOrigin;
  }
}
