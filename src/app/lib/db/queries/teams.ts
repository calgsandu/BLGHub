import { eq } from "drizzle-orm";
import { db, safe } from "../index";
import { teams, teamMembers } from "../schema";
import type { Team } from "../schema";

export async function getTeams(): Promise<Team[]> {
  return safe(db.select().from(teams).orderBy(teams.name), []);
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
