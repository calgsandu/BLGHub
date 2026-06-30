"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import {
  registrations, teams, players, teamMembers, tournamentEntries,
} from "../../lib/db/schema";
import type { RosterPlayer } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import type { ActionState } from "../../lib/admin/validation";

// neon-http driver has no interactive transactions — inserts are sequential.
export async function approveRegistration(id: number): Promise<ActionState> {
  await requireAdmin();
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, id));
  if (!reg) return { error: "Înscriere inexistentă." };
  if (reg.status === "approved") return { ok: true }; // idempotent

  const roster = (reg.roster as RosterPlayer[]) ?? [];

  try {
    let entryId: number;

    if (reg.mode === "team") {
      let teamId: number;

      if (reg.teamId) {
        // Înscriere logată — echipa persistentă există deja
        teamId = reg.teamId;
      } else {
        // Legacy: creare din roster (comportament vechi)
        const [team] = await db
          .insert(teams)
          .values({ name: reg.teamName ?? reg.captainName, tag: reg.teamTag, logoUrl: reg.teamLogoUrl })
          .returning({ id: teams.id });
        teamId = team.id;

        for (const p of roster) {
          const [player] = await db
            .insert(players)
            .values({ name: p.nickname, gamertag: p.nickname })
            .returning({ id: players.id });
          await db.insert(teamMembers).values({ teamId, playerId: player.id });
        }
      }

      const [entry] = await db
        .insert(tournamentEntries)
        .values({ tournamentId: reg.tournamentId, teamId })
        .returning({ id: tournamentEntries.id });
      entryId = entry.id;
    } else {
      let playerId: number;

      if (reg.playerId) {
        // Înscriere logată — player-ul există deja
        playerId = reg.playerId;
      } else {
        // Legacy: creare din captain
        const nick = roster[0]?.nickname ?? reg.captainName;
        const [player] = await db
          .insert(players)
          .values({ name: nick, gamertag: nick })
          .returning({ id: players.id });
        playerId = player.id;
      }

      const [entry] = await db
        .insert(tournamentEntries)
        .values({ tournamentId: reg.tournamentId, playerId })
        .returning({ id: tournamentEntries.id });
      entryId = entry.id;
    }

    await db
      .update(registrations)
      .set({ status: "approved", approvedEntryId: entryId, reviewedAt: new Date(), rejectReason: null })
      .where(eq(registrations.id, id));
  } catch (e) {
    return {
      error: /unique|duplicate/i.test(String(e))
        ? "Participantul pare deja înscris în acest turneu."
        : "Aprobarea a eșuat.",
    };
  }

  revalidatePath("/admin/registrations");
  revalidatePath(`/admin/registrations/${id}`);
  return { ok: true };
}

export async function rejectRegistration(id: number, reason: string): Promise<ActionState> {
  await requireAdmin();
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, id));
  if (!reg) return { error: "Înscriere inexistentă." };
  await db
    .update(registrations)
    .set({ status: "rejected", rejectReason: reason.trim() || null, reviewedAt: new Date() })
    .where(eq(registrations.id, id));
  revalidatePath("/admin/registrations");
  revalidatePath(`/admin/registrations/${id}`);
  return { ok: true };
}
