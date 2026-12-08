import { createNeonAuth } from "@neondatabase/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;
let instance: NeonAuth | undefined;

/**
 * Server-side Neon Auth instance (Better Auth proxy). Exposes Better Auth server
 * methods (signIn/signUp/signOut/getSession/...) plus handler() and middleware().
 * Created lazily on first use: Netlify evaluates the proxy bundle at deploy time
 * without env vars, and createNeonAuth throws if NEON_AUTH_COOKIE_SECRET is
 * missing or shorter than 32 chars.
 */
function getAuth(): NeonAuth {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: {
      secret: process.env.NEON_AUTH_COOKIE_SECRET!,
      // OAuth (Google) returns to the app via a cross-site top-level redirect from
      // the Neon Auth domain. The default "strict" drops the session cookie on that
      // navigation; "lax" is the correct mode for OAuth sign-in (Neon Auth docs).
      sameSite: "lax",
    },
  });
  return instance;
}

export const auth = new Proxy({} as NeonAuth, {
  get(_, key) {
    const target = getAuth();
    const value = Reflect.get(target, key);
    return typeof value === "function" ? value.bind(target) : value;
  },
});
