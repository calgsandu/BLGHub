import { cache } from "react";
import { sql } from "drizzle-orm";
import { db } from "../index";

/**
 * `neon_auth.user` is owned by Neon Auth (Better Auth, admin columns: role,
 * banned, banReason, banExpires). Raw SQL on purpose and deliberately kept out
 * of schema.ts — drizzle-kit must never generate migrations for a schema Neon
 * provisions and upgrades itself.
 */
export type AuthUserRow = {
  id: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
  role: string | null;
  banned: boolean | null;
  createdAt: Date;
};

export async function getAuthUsers(): Promise<AuthUserRow[]> {
  const res = await db.execute<AuthUserRow>(
    sql`select id, email, name, "emailVerified", role, banned, "createdAt"
        from neon_auth."user"
        order by "createdAt" desc`,
  );
  return res.rows;
}

// Called once per requireAdmin() — layout + page + actions all hit it in the
// same render, so memoize per request.
export const getUserRole = cache(async function getUserRole(userId: string): Promise<string | null> {
  const res = await db.execute<{ role: string | null }>(
    sql`select role from neon_auth."user" where id = ${userId}::uuid`,
  );
  return res.rows[0]?.role ?? null;
});

export async function setUserRole(userId: string, role: "admin" | "user"): Promise<void> {
  await db.execute(
    sql`update neon_auth."user" set role = ${role}, "updatedAt" = now() where id = ${userId}::uuid`,
  );
}
