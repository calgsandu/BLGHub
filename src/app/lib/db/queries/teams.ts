import { and, desc, eq, inArray } from "drizzle-orm";
import { db, safe } from "../index";
import {
  games, players, teams, teamMembers, tournamentEntries, tournaments,
} from "../schema";
import type { Team } from "../schema";
import type { AvatarConfig } from "../../avatar";

export async function getTeams(): Promise<Team[]> {
  return safe(db.select().from(teams).orderBy(teams.name), []);
}

export type IndexableTeamLink = { id: number; name: string; tag: string | null };

/** Doar echipele cu cel puțin un membru activ (la fel ca în sitemap.ts). */
export async function getIndexableTeamLinks(): Promise<IndexableTeamLink[]> {
  return safe(
    db
      .selectDistinct({ id: teams.id, name: teams.name, tag: teams.tag })
      .from(teams)
      .innerJoin(teamMembers, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.status, "active")),
    [],
  );
}

export async function getTeamById(id: number): Promise<Team | undefined> {
  const [row] = await db.select().from(teams).where(eq(teams.id, id));
  return row;
}

export async function getTeamMemberIds(teamId: number): Promise<number[]> {
  const rows = await db
    .select({ playerId: teamMembers.playerId })
    .from(teamMembers)
    .where(eq(teamMembers.teamId, teamId));
  return rows.map((r) => r.playerId);
}

export type TeamMemberView = {
  id: number;
  name: string;
  gamertag: string | null;
  slug: string | null;
  avatarUrl: string | null;
  avatarConfig: AvatarConfig | null;
  faceitNickname: string | null;
  faceitElo: number | null;
  faceitLevel: number | null;
  discord: string | null;
  role: "captain" | "player" | "sub";
  status: "invited" | "active";
};

export async function getTeamMembersDetailed(teamId: number): Promise<TeamMemberView[]> {
  const rows = await db
    .select({
      id: players.id, name: players.name, gamertag: players.gamertag, slug: players.slug,
      avatarUrl: players.avatarUrl, avatarConfig: players.avatarConfig, faceitNickname: players.faceitNickname,
      faceitElo: players.faceitElo, faceitLevel: players.faceitSkillLevel,
      discord: players.discord, role: teamMembers.role, status: teamMembers.status,
    })
    .from(teamMembers)
    .innerJoin(players, eq(teamMembers.playerId, players.id))
    .where(eq(teamMembers.teamId, teamId));
  // Căpitanul primul, apoi titulari, apoi rezerve.
  const order = { captain: 0, player: 1, sub: 2 } as const;
  return (rows as TeamMemberView[]).sort((a, b) => order[a.role] - order[b.role]);
}

export type TeamTournamentRow = {
  id: number;
  name: string;
  slug: string;
  gameShort: string;
  startsAt: Date | null;
  won: boolean;
};

export async function getTeamTournaments(teamId: number): Promise<TeamTournamentRow[]> {
  const rows = await db
    .select({
      id: tournaments.id, name: tournaments.name, slug: tournaments.slug,
      gameShort: games.short, startsAt: tournaments.startsAt,
      winnerTeamId: tournaments.winnerTeamId,
    })
    .from(tournamentEntries)
    .innerJoin(tournaments, eq(tournamentEntries.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .where(eq(tournamentEntries.teamId, teamId))
    .orderBy(desc(tournaments.startsAt));
  return rows.map((r) => ({ ...r, won: r.winnerTeamId === teamId }));
}

export type TeamCardStats = { members: number; avgElo: number | null; tournaments: number; wins: number };

/** Statistici pentru cardurile de echipă, batch (fără N+1). */
export async function getTeamCardStats(teamIds: number[]): Promise<Map<number, TeamCardStats>> {
  const out = new Map<number, TeamCardStats>();
  if (teamIds.length === 0) return out;
  for (const id of teamIds) out.set(id, { members: 0, avgElo: null, tournaments: 0, wins: 0 });

  const memberRows = await db
    .select({ teamId: teamMembers.teamId, elo: players.faceitElo })
    .from(teamMembers)
    .innerJoin(players, eq(teamMembers.playerId, players.id))
    .where(and(inArray(teamMembers.teamId, teamIds), eq(teamMembers.status, "active")));
  const elos = new Map<number, number[]>();
  for (const r of memberRows) {
    const s = out.get(r.teamId)!;
    s.members++;
    if (r.elo != null) elos.set(r.teamId, [...(elos.get(r.teamId) ?? []), r.elo]);
  }
  for (const [teamId, arr] of elos) {
    out.get(teamId)!.avgElo = Math.round(arr.reduce((s, x) => s + x, 0) / arr.length);
  }

  const entryRows = await db
    .select({ teamId: tournamentEntries.teamId, winnerTeamId: tournaments.winnerTeamId })
    .from(tournamentEntries)
    .innerJoin(tournaments, eq(tournamentEntries.tournamentId, tournaments.id))
    .where(inArray(tournamentEntries.teamId, teamIds));
  for (const r of entryRows) {
    if (r.teamId == null) continue;
    const s = out.get(r.teamId)!;
    s.tournaments++;
    if (r.winnerTeamId === r.teamId) s.wins++;
  }
  return out;
}
