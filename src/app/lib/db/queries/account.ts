import { eq, desc, and, ne } from "drizzle-orm";
import { db } from "../index";
import {
  players, teams, teamMembers, registrations, tournaments,
  playerRankingPoints,
} from "../schema";
import type { Player, Tournament } from "../schema";

export type MyRegistrationView = {
  id: number;
  tournamentId: number;
  tournamentName: string;
  tournamentSlug: string;
  mode: "solo" | "team";
  status: "pending" | "approved" | "rejected";
  teamName: string | null;
  captainName: string;
  createdAt: Date;
};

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

export async function getMyRegistrations(userId: string): Promise<MyRegistrationView[]> {
  const rows = await db
    .select({
      id: registrations.id,
      tournamentId: registrations.tournamentId,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      mode: registrations.mode,
      status: registrations.status,
      teamName: registrations.teamName,
      captainName: registrations.captainName,
      createdAt: registrations.createdAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(eq(registrations.userId, userId))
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
