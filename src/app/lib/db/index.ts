import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle({ client: sql, schema, casing: "snake_case" });

/** Totul sau nimic: driverul HTTP nu are tranzacții interactive, dar un batch e una singură. */
export async function writeAll(writes: Parameters<typeof db.batch>[0][number][]): Promise<void> {
  const [first, ...rest] = writes;
  if (first) await db.batch([first, ...rest]);
}

// ponytail: public list pages render their empty states instead of 500-ing
// when the DB is unreachable. Detail lookups still throw (they 404 upstream).
export async function safe<T>(q: Promise<T>, fallback: T): Promise<T> {
  try {
    return await q;
  } catch (e) {
    console.error("[db] query failed:", (e as Error).message);
    return fallback;
  }
}
