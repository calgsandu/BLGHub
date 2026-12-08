import { NextResponse, type NextRequest } from "next/server";
import { auth } from "./app/lib/auth/server";

/**
 * Neon Auth middleware. REQUIRED for OAuth/social sign-in (Google): after the
 * provider redirects back, Neon Auth appends a one-time verifier token to the
 * callbackURL. Only this middleware exchanges that token for the app-domain
 * session cookie (`exchangeOAuthToken`); without it the session never lands on
 * the app and the user is bounced back to the login page. It also guards /admin,
 * redirecting unauthenticated users to /autentificare.
 *
 * Scoped to /admin (the OAuth callbackURL) so public pages are untouched.
 */
// Lazy: Netlify evaluates this bundle at deploy time without env vars.
let neonAuthMiddlewareInstance: ReturnType<typeof auth.middleware> | undefined;
const neonAuthMiddleware = (request: NextRequest) =>
  (neonAuthMiddlewareInstance ??= auth.middleware({ loginUrl: "/autentificare" }))(request);

/**
 * Server Actions (e.g. saving the avatar, admin mutations) POST to the same
 * URL as the page. @neondatabase/auth's middleware forwards that method as-is
 * when it proxies the session check to Neon Auth's GET-only /get-session
 * endpoint, so the lookup always fails on POST, the middleware thinks the
 * session is gone, and redirects the action to /autentificare — which breaks
 * the action's flight response ("An unexpected response was received from
 * the server"). requireUser()/requireAdmin() already guard /cont and /admin
 * server-side, and the OAuth callback only ever arrives as GET, so it's safe
 * to run Neon Auth's middleware on GET requests only.
 */
export default function proxy(request: NextRequest) {
  if (request.method !== "GET") return NextResponse.next();
  return neonAuthMiddleware(request);
}

export const config = {
  // /admin: guard + OAuth token exchange. /cont: Google callbackURL now lands here,
  // so the verifier token must be exchanged on /cont too (else session never lands).
  matcher: ["/admin/:path*", "/cont/:path*"],
};
