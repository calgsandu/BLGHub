import { db } from "../index";
import { teams } from "../schema";
import type { Team } from "../schema";

export async function getTeams(): Promise<Team[]> {
  return db.select().from(teams).orderBy(teams.name);
}
