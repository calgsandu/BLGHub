import { lt, sql } from "drizzle-orm";
import { publicActionRateLimits } from "../db/schema";
import { hashOpaqueToken } from "./token";

export type PublicRateLimitScope =
  | "newsletter"
  | "contact"
  | "auth-reset"
  | "auth-verification"
  | "auth-signin"
  | "auth-signup"
  | "team-invite";

export async function checkPublicRateLimit({
  scope,
  identifiers,
  limit = 5,
  windowMs = 15 * 60_000,
  now = new Date(),
}: {
  scope: PublicRateLimitScope;
  identifiers: string[];
  limit?: number;
  windowMs?: number;
  now?: Date;
}): Promise<boolean> {
  const values = [...new Set(identifiers.map((value) => value.trim().toLowerCase()).filter(Boolean))];
  if (values.length === 0) return false;

  const { db } = await import("../db");
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const counts = await Promise.all(
    values.map(async (value) => {
      const fingerprintHash = hashOpaqueToken(`${scope}:${value}`);
      const [row] = await db
        .insert(publicActionRateLimits)
        .values({ scope, fingerprintHash, windowStart })
        .onConflictDoUpdate({
          target: [
            publicActionRateLimits.scope,
            publicActionRateLimits.fingerprintHash,
            publicActionRateLimits.windowStart,
          ],
          set: {
            count: sql`${publicActionRateLimits.count} + 1`,
            updatedAt: now,
          },
        })
        .returning({ count: publicActionRateLimits.count });
      return row?.count ?? limit + 1;
    }),
  );

  return counts.every((count) => count <= limit);
}

export async function deleteExpiredRateLimits(before: Date): Promise<number> {
  const { db } = await import("../db");
  const rows = await db
    .delete(publicActionRateLimits)
    .where(lt(publicActionRateLimits.windowStart, before))
    .returning({ id: publicActionRateLimits.id });
  return rows.length;
}
