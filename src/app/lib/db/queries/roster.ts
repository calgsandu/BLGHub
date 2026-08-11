import { asc, eq } from "drizzle-orm";
import { db, safe } from "../index";
import { rosterMembers, type RosterMember } from "../schema";
import { TEAM, type Player } from "../../team";

/** Roster-ul BLG Hub din DB, ca `Player` pt. TeamReveal. Fallback pe TEAM
 *  hardcodat când DB e jos sau tabela e goală (site-ul nu rămâne fără roster). */
export async function getRosterPlayers(): Promise<Player[]> {
  const rows = await safe(
    db.select().from(rosterMembers).orderBy(asc(rosterMembers.sortOrder), asc(rosterMembers.id)),
    [] as RosterMember[],
  );
  if (rows.length === 0) return TEAM;
  return rows.map((r) => ({
    id: String(r.id),
    handle: r.handle,
    name: r.name,
    role: r.role,
    game: r.game,
    initials: r.initials,
    accent: r.accent,
    status: r.status ?? undefined,
    stats: [],
  }));
}

export async function getRosterMembers(): Promise<RosterMember[]> {
  return safe(
    db.select().from(rosterMembers).orderBy(asc(rosterMembers.sortOrder), asc(rosterMembers.id)),
    [],
  );
}

export async function getRosterMemberById(id: number): Promise<RosterMember | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const rows = await db.select().from(rosterMembers).where(eq(rosterMembers.id, id)).limit(1);
  return rows[0];
}
