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
export default auth.middleware({ loginUrl: "/autentificare" });

export const config = {
  // /admin: guard + OAuth token exchange. /cont: Google callbackURL now lands here,
  // so the verifier token must be exchanged on /cont too (else session never lands).
  matcher: ["/admin/:path*", "/cont/:path*"],
};
