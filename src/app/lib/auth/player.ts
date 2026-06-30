import { eq } from "drizzle-orm";
import { db } from "../db/index";
import { players } from "../db/schema";

/**
 * Ensures a `players` row exists for a Neon Auth user.
 * Priority: userId match → email match (link historical) → insert new.
 * Returns the player id.
 */
export async function createOrLinkPlayer(
  userId: string,
  email: string,
  name: string,
): Promise<number> {
  const [byUserId] = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.userId, userId));
  if (byUserId) return byUserId.id;

  const [byEmail] = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.email, email));
  if (byEmail) {
    await db.update(players).set({ userId }).where(eq(players.id, byEmail.id));
    return byEmail.id;
  }

  const [newPlayer] = await db
    .insert(players)
    .values({ userId, email, name, gamertag: name })
    .returning({ id: players.id });
  return newPlayer.id;
}
