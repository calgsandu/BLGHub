/**
 * Backfill one-off după migrația 0015:
 *  - registrations.state = status (istoric: pending/approved/rejected)
 *  - players.slug generat din gamertag/nume
 * Rulează: pnpm tsx --env-file=.env.local scripts/backfill-elevation.ts
 */
import { eq, isNull, sql } from "drizzle-orm";
import { db } from "../src/app/lib/db/index";
import { players, registrations } from "../src/app/lib/db/schema";
import { playerSlug } from "../src/app/lib/players/slug";

async function main() {
  const regs = await db.execute(
    sql`update registrations set state = status::text::registration_state where state = 'pending' and status != 'pending'`,
  );
  console.log("registrations state backfilled:", regs.rowCount);

  const rows = await db
    .select({ id: players.id, name: players.name, gamertag: players.gamertag })
    .from(players)
    .where(isNull(players.slug));
  const existing = await db.select({ slug: players.slug }).from(players);
  const taken = new Set(existing.map((r) => r.slug).filter((s): s is string => !!s));

  for (const p of rows) {
    const slug = playerSlug(p.gamertag || p.name, taken);
    taken.add(slug);
    await db.update(players).set({ slug }).where(eq(players.id, p.id));
  }
  console.log("player slugs backfilled:", rows.length);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
