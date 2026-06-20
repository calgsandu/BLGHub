import { db } from "../index";
import { games } from "../schema";
import type { Game } from "../schema";
import { gamesBySlug, type GameView } from "../transforms";

export async function getGames(): Promise<Game[]> {
  return db.select().from(games).orderBy(games.id);
}

export async function getGamesMap(): Promise<Record<string, GameView>> {
  return gamesBySlug(await getGames());
}
