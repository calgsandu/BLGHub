import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "./server";
import { getUserRole } from "../db/queries/users";

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  emailVerified?: boolean;
};

/**
 * Current Neon Auth user (server-side), or null when unauthenticated.
 *
 * `cache`d per request: a single admin render calls this from the layout, the
 * page and requireAdmin(), and each call is otherwise a fresh HTTP round-trip
 * to Neon Auth's /get-session.
 */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<AuthUser | null> {
  const { data } = await auth.getSession();
  return (data?.user as AuthUser | undefined) ?? null;
});

/** Require an authenticated user; redirect to the login page when there is none. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/autentificare");
  return user;
}

/** True when the email is in the ADMIN_EMAILS allowlist (case-insensitive, trimmed). */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

/**
 * Admin = `role = 'admin'` on the Neon Auth user row (`neon_auth.user`, granted
 * from /admin/utilizatori), with ADMIN_EMAILS kept as a bootstrap allowlist so
 * the first admin — and the recovery path if the column is edited away — never
 * depends on the database.
 */
export async function isAdminUser(user: AuthUser): Promise<boolean> {
  if (isAdminEmail(user.email)) return true;
  return (await getUserRole(user.id)) === "admin";
}

/**
 * Require an admin user: redirect to login if anonymous, to home if not an admin,
 * to the verification screen if the address itself is not yet proven.
 *
 * Sign-up is open and never enforces verification. Without the emailVerified gate,
 * any allowlisted address that has no account yet can be claimed by whoever signs
 * up with it first — a full admin takeover with no credentials required.
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/autentificare");
  if (!(await isAdminUser(user))) redirect("/");
  if (!user.emailVerified) {
    redirect(`/autentificare/verifica?email=${encodeURIComponent(user.email)}`);
  }
  return user;
}
