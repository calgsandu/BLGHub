import { eq } from "drizzle-orm";
import { db } from "../index";
import { tournamentFormats } from "../schema";
import type { TournamentFormat } from "../schema";

export async function getFormats(): Promise<TournamentFormat[]> {
  return db.select().from(tournamentFormats).orderBy(tournamentFormats.name);
}

export async function getFormatById(id: number): Promise<TournamentFormat | undefined> {
  const [row] = await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, id));
  return row;
}
