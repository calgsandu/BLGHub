import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, safe } from "../index";
import { games } from "../schema";
import type { Game } from "../schema";
import { gamesBySlug, type GameView } from "../transforms";

// Every home/list page renders 5-7 sections that each need the games map. React
// `cache` collapses those into one query per request instead of one per section.
export const getGames = cache(async function getGames(): Promise<Game[]> {
  return safe(db.select().from(games).orderBy(games.id), []);
});

export const getGamesMap = cache(async function getGamesMap(): Promise<Record<string, GameView>> {
  return gamesBySlug(await getGames());
});

export async function getGameById(id: number): Promise<Game | undefined> {
  const [row] = await db.select().from(games).where(eq(games.id, id));
  return row;
}
