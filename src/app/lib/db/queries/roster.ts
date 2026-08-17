import { asc, eq } from "drizzle-orm";
import { db, safe } from "../index";
import { rosterMembers, type RosterMember } from "../schema";
import { TEAM, type Player, type PlayerStat } from "../../team";
import { faceitConfigured, getCs2Stats, getPlayerByNickname } from "../../faceit/client";
import { toPlayerStats } from "../../faceit/stats";

/** Roster-ul BLG Hub din DB, ca `Player` pt. TeamReveal. Fallback pe TEAM
 *  hardcodat când DB e jos sau tabela e goală (site-ul nu rămâne fără roster). */
export async function getRosterPlayers(): Promise<Player[]> {
  const rows = await safe(
    db.select().from(rosterMembers).orderBy(asc(rosterMembers.sortOrder), asc(rosterMembers.id)),
    [] as RosterMember[],
  );
  if (rows.length === 0) return TEAM;
  const stats = await liveStats(rows);
  return rows.map((r) => ({
    id: String(r.id),
    handle: r.handle,
    name: r.name,
    role: r.role,
    game: r.game,
    initials: r.initials,
    accent: r.accent,
    status: r.status ?? undefined,
    photo: r.photoUrl ?? undefined,
    bio: r.bio ?? undefined,
    stats: stats.get(r.id) ?? [],
  }));
}

/** Statistici FACEIT live pt. membrii care au `faceitNickname` setat. Apelurile
 *  sunt cache-uite 10 min de `fetch` (client.ts); orice eșec = fără stats, deci
 *  cardul cade înapoi pe linia de status. */
async function liveStats(rows: RosterMember[]): Promise<Map<number, PlayerStat[]>> {
  const out = new Map<number, PlayerStat[]>();
  const targets = rows.filter((r) => r.faceitNickname?.trim());
  if (!faceitConfigured() || targets.length === 0) return out;

  await Promise.all(
    targets.map(async (r) => {
      const p = await getPlayerByNickname(r.faceitNickname!.trim());
      if (!p) return;
      const cs2 = p.games?.cs2;
      const s = await getCs2Stats(p.player_id);
      const stats = toPlayerStats(cs2?.faceit_elo, cs2?.skill_level, s);
      if (stats.length > 0) out.set(r.id, stats);
    }),
  );
  return out;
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
