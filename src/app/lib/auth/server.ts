import { createNeonAuth } from "@neondatabase/auth/next/server";

/**
 * Server-side Neon Auth instance (Better Auth proxy). Exposes Better Auth server
 * methods (signIn/signUp/signOut/getSession/...) plus handler() and middleware().
 * Throws at import if NEON_AUTH_COOKIE_SECRET is shorter than 32 chars.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
    // OAuth (Google) returns to the app via a cross-site top-level redirect from
    // the Neon Auth domain. The default "strict" drops the session cookie on that
    // navigation; "lax" is the correct mode for OAuth sign-in (Neon Auth docs).
    sameSite: "lax",
  },
});
