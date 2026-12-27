import { eq, desc, and, or, ne, gt, inArray } from "drizzle-orm";
import { db } from "../index";
import {
  players, teams, teamMembers, registrations, registrationSlots, tournaments,
  playerRankingPoints,
} from "../schema";
import type { Player, Tournament } from "../schema";
import type { AvatarConfig } from "../../avatar";

export type MyRegistrationView = {
  id: number;
  tournamentId: number;
  tournamentName: string;
  tournamentSlug: string;
  mode: "solo" | "team";
  status: "pending" | "approved" | "rejected";
  state: string;
  waitlistPosition: number | null;
  teamName: string | null;
  captainName: string;
  createdAt: Date;
  reviewedAt: Date | null;
  tournamentStartsAt: Date | null;
  checkinOpensAt: Date | null;
  checkinClosesAt: Date | null;
};

export type RecentTournament = Pick<Tournament, "id" | "name" | "slug" | "createdAt">;

export type PrizeTournament = Pick<Tournament, "id" | "name" | "slug" | "startsAt" | "prize">;

export type MyTeam = {
  id: number;
  name: string;
  tag: string | null;
  logoUrl: string | null;
  role: "captain" | "member";
};

export type PendingInvitation = {
  teamId: number;
  teamName: string;
  role: string;
};

export async function getPlayerByUserId(userId: string): Promise<Player | null> {
  const [p] = await db.select().from(players).where(eq(players.userId, userId));
  return p ?? null;
}

export async function updatePlayerAvatarConfig(playerId: number, avatarConfig: AvatarConfig): Promise<void> {
  await db
    .update(players)
    .set({ avatarConfig })
    .where(eq(players.id, playerId));
}

export async function updatePlayerProfile(
  playerId: number,
  profile: { name: string; phone: string | null; discord: string | null },
): Promise<void> {
  await db.update(players).set(profile).where(eq(players.id, playerId));
}

export type PlayerFaceitData = {
  faceitId: string;
  faceitNickname: string;
  faceitElo: number | null;
  faceitSkillLevel: number | null;
} | null;

export async function updatePlayerFaceit(playerId: number, data: PlayerFaceitData): Promise<void> {
  await db
    .update(players)
    .set(data ?? { faceitId: null, faceitNickname: null, faceitElo: null, faceitSkillLevel: null })
    .where(eq(players.id, playerId));
}

export async function updatePlayerDiscord(playerId: number, discord: string | null): Promise<void> {
  await db.update(players).set({ discord }).where(eq(players.id, playerId));
}

export async function updateNotificationsSeenAt(playerId: number): Promise<void> {
  await db.update(players).set({ notificationsSeenAt: new Date() }).where(eq(players.id, playerId));
}

export async function getRecentTournaments(sinceDays: number, limit = 10): Promise<RecentTournament[]> {
  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000);
  return db
    .select({ id: tournaments.id, name: tournaments.name, slug: tournaments.slug, createdAt: tournaments.createdAt })
    .from(tournaments)
    .where(gt(tournaments.createdAt, since))
    .orderBy(desc(tournaments.createdAt))
    .limit(limit);
}

/** Înscrierile făcute de tine și cele în care ești doar în roster. */
export async function getMyRegistrations(userId: string): Promise<MyRegistrationView[]> {
  const rows = await db
    .select({
      id: registrations.id,
      tournamentId: registrations.tournamentId,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      mode: registrations.mode,
      status: registrations.status,
      state: registrations.state,
      waitlistPosition: registrations.waitlistPosition,
      teamName: registrations.teamName,
      captainName: registrations.captainName,
      createdAt: registrations.createdAt,
      reviewedAt: registrations.reviewedAt,
      tournamentStartsAt: tournaments.startsAt,
      checkinOpensAt: tournaments.checkinOpensAt,
      checkinClosesAt: tournaments.checkinClosesAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(or(
      eq(registrations.userId, userId),
      inArray(
        registrations.id,
        db.select({ id: registrationSlots.registrationId }).from(registrationSlots).where(eq(registrationSlots.userId, userId)),
      ),
    ))
    .orderBy(desc(registrations.createdAt));
  return rows as MyRegistrationView[];
}

export async function getMyTotalPoints(playerId: number): Promise<number> {
  const rows = await db
    .select({ points: playerRankingPoints.points })
    .from(playerRankingPoints)
    .where(eq(playerRankingPoints.playerId, playerId));
  return rows.reduce((sum, r) => sum + r.points, 0);
}

export async function getMyPrizeTournaments(playerId: number): Promise<PrizeTournament[]> {
  return db
    .select({
      id: tournaments.id,
      name: tournaments.name,
      slug: tournaments.slug,
      startsAt: tournaments.startsAt,
      prize: tournaments.prize,
    })
    .from(tournaments)
    .where(eq(tournaments.winnerPlayerId, playerId));
}

export async function getMyTeams(playerId: number): Promise<MyTeam[]> {
  const rows = await db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
    .from(teams)
    .where(eq(teams.captainPlayerId, playerId));
  return rows.map((t) => ({ ...t, role: "captain" as const }));
}

export async function getTeamMemberships(playerId: number): Promise<MyTeam[]> {
  const rows = await db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    // ponytail: exclude captain's own teams — they come from getMyTeams; avoids double-listing
    .where(and(
      eq(teamMembers.playerId, playerId),
      eq(teamMembers.status, "active"),
      ne(teamMembers.role, "captain"),
    ));
  return rows.map((t) => ({ ...t, role: "member" as const }));
}

export async function getPendingInvitations(playerId: number): Promise<PendingInvitation[]> {
  const rows = await db
    .select({ teamId: teamMembers.teamId, teamName: teams.name, role: teamMembers.role })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "invited")));
  return rows as PendingInvitation[];
}
