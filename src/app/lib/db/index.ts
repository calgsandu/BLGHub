import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle({ client: sql, schema, casing: "snake_case" });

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
