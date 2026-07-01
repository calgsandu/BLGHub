import { eq } from "drizzle-orm";
import { db, safe } from "../index";
import { games } from "../schema";
import type { Game } from "../schema";
import { gamesBySlug, type GameView } from "../transforms";

export async function getGames(): Promise<Game[]> {
  return safe(db.select().from(games).orderBy(games.id), []);
}

export async function getGamesMap(): Promise<Record<string, GameView>> {
  return gamesBySlug(await getGames());
}

export async function getGameById(id: number): Promise<Game | undefined> {
  const [row] = await db.select().from(games).where(eq(games.id, id));
  return row;
}
