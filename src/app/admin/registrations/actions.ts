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
import {
  closeCheckin, hasFreeSlot, markApproved, markWaitlisted, promoteFromWaitlist,
} from "../../lib/db/queries/enrollment";
import { queueRegistrationEvent } from "../../lib/email/events";

// neon-http driver has no interactive transactions — inserts are sequential.
export async function approveRegistration(id: number): Promise<ActionState> {
  await requireAdmin();
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, id));
  if (!reg) return { error: "Înscriere inexistentă." };
  if (reg.status === "approved") return { ok: true }; // idempotent

  // Turneu plin → lista de așteptare, nu entry.
  if (!(await hasFreeSlot(reg.tournamentId))) {
    await markWaitlisted(reg.id, reg.tournamentId);
    await queueRegistrationEvent("registration-waitlisted", id).catch(() => undefined);
    revalidatePath("/admin/registrations");
    revalidatePath(`/admin/registrations/${id}`);
    return { ok: true };
  }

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

    await markApproved(id, entryId);
    await queueRegistrationEvent("registration-approved", id).catch(() => undefined);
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
    .set({ status: "rejected", state: "rejected", rejectReason: reason.trim() || null, reviewedAt: new Date() })
    .where(eq(registrations.id, id));
  await queueRegistrationEvent("registration-rejected", id).catch(() => undefined);
  // Reject pe o înscriere aprobată eliberează un loc → promovează waitlist-ul.
  if (reg.state === "approved" || reg.state === "waitlisted") {
    const promotedId = await promoteFromWaitlist(reg.tournamentId);
    if (promotedId) {
      await queueRegistrationEvent("registration-promoted", promotedId).catch(() => undefined);
    }
  }
  revalidatePath("/admin/registrations");
  revalidatePath(`/admin/registrations/${id}`);
  return { ok: true };
}

/** Buton admin: închide check-in-ul — no-show pentru neconfirmați + promovare waitlist. */
export async function closeCheckinAction(tournamentId: number): Promise<ActionState> {
  await requireAdmin();
  const result = await closeCheckin(tournamentId);
  for (const promotedId of result.promotedIds) {
    await queueRegistrationEvent("registration-promoted", promotedId).catch(() => undefined);
  }
  revalidatePath("/admin/registrations");
  revalidatePath("/admin/tournaments");
  return { ok: true };
}
