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
  },
});
