import { asc, eq } from "drizzle-orm";
import { db, safe } from "../index";
import { partners } from "../schema";
import type { Partner } from "../schema";

export async function getPartners(): Promise<Partner[]> {
  return safe(db.select().from(partners).orderBy(asc(partners.sortOrder), asc(partners.name)), []);
}

export async function getPartnerById(id: number): Promise<Partner | undefined> {
  const [row] = await db.select().from(partners).where(eq(partners.id, id));
  return row;
}
