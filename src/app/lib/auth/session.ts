import { redirect } from "next/navigation";
import { auth } from "./server";

export type AuthUser = { id: string; email: string; name?: string | null };

/** Current Neon Auth user (server-side), or null when unauthenticated. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data } = await auth.getSession();
  return (data?.user as AuthUser | undefined) ?? null;
}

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

/** Require an admin user: redirect to login if anonymous, to home if not an admin. */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/autentificare");
  if (!isAdminEmail(user.email)) redirect("/");
  return user;
}
