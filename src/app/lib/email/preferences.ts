import { eq } from "drizzle-orm";
import { emailPreferences } from "../db/schema";

export type PlayerEmailPreferences = {
  teamInvites: boolean;
  tournamentUpdates: boolean;
  checkinReminders: boolean;
};

export const DEFAULT_EMAIL_PREFERENCES: PlayerEmailPreferences = {
  teamInvites: true,
  tournamentUpdates: true,
  checkinReminders: true,
};

export async function getEmailPreferences(playerId: number): Promise<PlayerEmailPreferences> {
  const { db } = await import("../db");
  const [row] = await db
    .select({
      teamInvites: emailPreferences.teamInvites,
      tournamentUpdates: emailPreferences.tournamentUpdates,
      checkinReminders: emailPreferences.checkinReminders,
    })
    .from(emailPreferences)
    .where(eq(emailPreferences.playerId, playerId))
    .limit(1);
  return row ?? DEFAULT_EMAIL_PREFERENCES;
}

export async function saveEmailPreferences(
  playerId: number,
  input: PlayerEmailPreferences,
): Promise<void> {
  const { db } = await import("../db");
  await db
    .insert(emailPreferences)
    .values({ playerId, ...input, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: emailPreferences.playerId,
      set: { ...input, updatedAt: new Date() },
    });
}
