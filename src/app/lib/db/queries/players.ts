import { eq } from "drizzle-orm";
import { db, safe } from "../index";
import { players } from "../schema";
import type { Player } from "../schema";

export async function getPlayers(): Promise<Player[]> {
  return safe(db.select().from(players).orderBy(players.name), []);
}

export async function getPlayerById(id: number): Promise<Player | undefined> {
  const [row] = await db.select().from(players).where(eq(players.id, id));
  return row;
}
