import { db } from "../index";
import { players } from "../schema";
import type { Player } from "../schema";

export async function getPlayers(): Promise<Player[]> {
  return db.select().from(players).orderBy(players.name);
}
