import { eq, and, ne, isNull, inArray } from "drizzle-orm";
import { db } from "../db/index";
import {
  players, teams, teamMembers, tournaments, tournamentEntries,
  registrations, registrationSlots, playerRankingPoints,
} from "../db/schema";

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

/**
 * FACEIT OAuth dovedește că userul deține acel cont, deci putem revendica un
 * rând `players` istoric (fără userId) care are același guid.
 * Rândul legacy supraviețuiește — el ține istoricul de turnee, slug-ul public
 * și gamertag-ul — iar rândul creat la înregistrare e mutat în el și șters.
 * Fără potrivire, întoarce id-ul primit neschimbat.
 *
 * Potrivirea se face DOAR pe guid. Nickname-urile FACEIT se pot schimba și se
 * eliberează: cine își lua nickname-ul vechi al altcuiva prelua palmaresul,
 * slug-ul public și punctele acelui jucător, ireversibil (rândul curent e șters
 * în același batch). OAuth dovedește contul de acum, nu identitatea istorică.
 */
export async function claimLegacyPlayerByFaceit(
  currentPlayerId: number,
  faceitId: string,
  faceitNickname: string,
): Promise<number> {
  const [legacy] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(
      isNull(players.userId),
      ne(players.id, currentPlayerId),
      eq(players.faceitId, faceitId),
    ))
    .limit(1);
  if (!legacy) return currentPlayerId;

  const [me] = await db.select().from(players).where(eq(players.id, currentPlayerId));
  if (!me) return currentPlayerId;

  const from = currentPlayerId;
  const to = legacy.id;

  // Echipele/intrările în care rândul legacy e deja prezent: cheile unice
  // (team_id, player_id) și (tournament_id, player_id) ar refuza mutarea.
  const legacyTeams = db.select({ id: teamMembers.teamId }).from(teamMembers).where(eq(teamMembers.playerId, to));
  const legacyEntries = db.select({ id: tournamentEntries.tournamentId }).from(tournamentEntries).where(eq(tournamentEntries.playerId, to));

  await db.batch([
    db.delete(teamMembers).where(and(eq(teamMembers.playerId, from), inArray(teamMembers.teamId, legacyTeams))),
    db.delete(tournamentEntries).where(and(eq(tournamentEntries.playerId, from), inArray(tournamentEntries.tournamentId, legacyEntries))),

    db.update(teamMembers).set({ playerId: to }).where(eq(teamMembers.playerId, from)),
    db.update(tournamentEntries).set({ playerId: to }).where(eq(tournamentEntries.playerId, from)),
    db.update(teams).set({ captainPlayerId: to }).where(eq(teams.captainPlayerId, from)),
    db.update(tournaments).set({ winnerPlayerId: to }).where(eq(tournaments.winnerPlayerId, from)),
    db.update(registrations).set({ playerId: to }).where(eq(registrations.playerId, from)),
    db.update(registrationSlots).set({ playerId: to }).where(eq(registrationSlots.playerId, from)),
    db.update(playerRankingPoints).set({ playerId: to }).where(eq(playerRankingPoints.playerId, from)),

    // Ștergerea vine ÎNAINTEA update-ului: user_id și email sunt unice, iar
    // rândul nou le ține încă. Nimic nu-l mai referă, deci nu cascadează.
    db.delete(players).where(eq(players.id, from)),
    db.update(players).set({
      userId: me.userId,
      email: me.email,
      phone: me.phone ?? undefined,
      discord: me.discord ?? undefined,
      avatarConfig: me.avatarConfig ?? undefined,
      faceitId,
      faceitNickname,
    }).where(eq(players.id, to)),
  ]);

  return to;
}
