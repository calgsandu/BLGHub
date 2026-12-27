import { eq, and, or, ne, isNull, inArray, like, sql } from "drizzle-orm";
import type { AuthUser } from "./session";
import { db } from "../db/index";
import { playerSlug } from "../players/slug";
import {
  players, teams, teamMembers, tournaments, tournamentEntries,
  registrations, registrationSlots, playerRankingPoints,
} from "../db/schema";

/** A free public address for this name. Without one a player has no profile and is missing from /jucatori. */
export async function freePlayerSlug(name: string): Promise<string> {
  const root = playerSlug(name, new Set());
  const rows = await db.select({ slug: players.slug }).from(players).where(like(players.slug, `${root}%`));
  return playerSlug(name, new Set(rows.flatMap((r) => r.slug ?? [])));
}

/**
 * Ensures a `players` row exists for a Neon Auth user.
 * Priority: userId match, then a historical row with the same email, then insert.
 *
 * Sign-up is open, so an address proves nothing until it is verified: linking on
 * an unverified one hands that player's profile to whoever typed the email first.
 * A row that belongs to another live account is never reassigned; one whose
 * account was deleted is. Returns null when the address is taken by a row this
 * user may not claim (yet): the unique index on email keeps that row intact.
 */
export async function createOrLinkPlayer(user: AuthUser): Promise<number | null> {
  const userId = user.id;
  const [byUserId] = await db
    .select({ id: players.id, slug: players.slug, name: players.name, gamertag: players.gamertag })
    .from(players)
    .where(eq(players.userId, userId));
  if (byUserId) {
    if (!byUserId.slug) {
      const slug = await freePlayerSlug(byUserId.gamertag || byUserId.name);
      // Two namesakes in the same instant: the loser gets the next number on their next visit.
      await db.update(players).set({ slug }).where(eq(players.id, byUserId.id)).catch(() => {});
    }
    return byUserId.id;
  }

  const address = user.email.trim().toLowerCase();
  if (user.emailVerified) {
    const [linked] = await db
      .update(players)
      .set({ userId })
      .where(and(
        eq(players.email, address),
        or(
          isNull(players.userId),
          sql`not exists (select 1 from neon_auth."user" u where u.id::text = ${players.userId})`,
        ),
      ))
      .returning({ id: players.id });
    if (linked) return linked.id;
  }

  // Shown on public pages, so never fall back to the email address.
  const name = user.name?.trim().slice(0, 60) || "Jucător nou";
  const [created] = await db
    .insert(players)
    .values({ userId, email: address, name, gamertag: name, slug: await freePlayerSlug(name) })
    .onConflictDoNothing()
    .returning({ id: players.id });
  return created?.id ?? null;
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
