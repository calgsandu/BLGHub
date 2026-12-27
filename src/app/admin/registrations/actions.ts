"use server";
import { revalidateSite } from "../../lib/revalidate";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { registrations, tournaments } from "../../lib/db/schema";
import type { Registration } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import type { ActionState } from "../../lib/admin/validation";
import {
  closeCheckin, createEntryForRegistration, findEntryForRegistration, hasFreeSlot,
  markApproved, markRejected, markWaitlisted, promoteFromWaitlist,
} from "../../lib/db/queries/enrollment";
import { checkinWindow } from "../../lib/tournament/checkin";
import { canTransition } from "../../lib/tournament/registrationState";
import { hasPlayedMatches } from "../../lib/tournament/service";
import { logEmailFailure, queueRegistrationEvent } from "../../lib/email/events";

const CHANGED = "Înscrierea s-a schimbat între timp. Reîncarcă pagina.";

async function getRegistration(id: number): Promise<Registration | undefined> {
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, id));
  return reg as Registration | undefined;
}

export async function approveRegistration(id: number): Promise<ActionState> {
  await requireAdmin();
  const reg = await getRegistration(id);
  if (!reg) return { error: "Înscriere inexistentă." };
  if (reg.state === "approved" || reg.state === "checked_in") return { ok: true }; // idempotent
  if (!canTransition(reg.state, "approved")) {
    return { error: reg.state === "no_show" ? "Check-in ratat, locul a fost deja eliberat." : "Echipa nu a trimis încă înscrierea." };
  }

  // Cel adăugat deja de admin își ocupă singur locul.
  if (!(await findEntryForRegistration(reg))) {
    // Venit după start n-ar avea cu cine juca, iar emailul i-ar spune că e în turneu.
    const [t] = await db.select({ status: tournaments.status }).from(tournaments).where(eq(tournaments.id, reg.tournamentId));
    if (t?.status === "past" || (await hasPlayedMatches(reg.tournamentId))) {
      return { error: "Turneul a început sau s-a încheiat, nu mai poate intra nimeni." };
    }
    // Turneu plin → lista de așteptare, nu entry.
    if (!(await hasFreeSlot(reg.tournamentId))) {
      if (reg.state === "waitlisted") return { error: "Turneul e încă plin. Rămâne pe lista de așteptare." };
      if (!(await markWaitlisted(reg))) return { error: CHANGED };
      await queueRegistrationEvent("registration-waitlisted", id).catch(logEmailFailure);
      revalidateSite();
      return { ok: true };
    }
  }

  const entryId = await createEntryForRegistration(reg);
  if (!entryId) return { error: "Echipa sau jucătorul din înscriere nu mai există." };
  if (!(await markApproved(reg, entryId))) return { error: CHANGED };
  await queueRegistrationEvent("registration-approved", id).catch(logEmailFailure);

  revalidateSite();
  return { ok: true };
}

export async function rejectRegistration(id: number, reason: string): Promise<ActionState> {
  await requireAdmin();
  const reg = await getRegistration(id);
  if (!reg) return { error: "Înscriere inexistentă." };
  if (!canTransition(reg.state, "rejected")) return { error: "Înscrierea nu poate fi respinsă în starea asta." };
  const inTournament = reg.state === "approved" || reg.state === "checked_in";
  if (inTournament && (await hasPlayedMatches(reg.tournamentId))) {
    return { error: "Turneul a început, participantul nu mai poate fi retras." };
  }
  if (!(await markRejected(reg, reason.trim().slice(0, 500) || null))) return { error: CHANGED };
  await queueRegistrationEvent("registration-rejected", id).catch(logEmailFailure);
  // Reject pe o înscriere aprobată eliberează un loc → promovează waitlist-ul.
  if (inTournament) {
    const promotedId = await promoteFromWaitlist(reg.tournamentId);
    if (promotedId) {
      await queueRegistrationEvent("registration-promoted", promotedId).catch(logEmailFailure);
    }
  }
  revalidateSite();
  return { ok: true };
}

/** Buton admin: închide check-in-ul — no-show pentru neconfirmați + promovare waitlist. */
export async function closeCheckinAction(tournamentId: number): Promise<ActionState> {
  await requireAdmin();
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  // Înainte de deschidere nimeni n-a putut confirma: închiderea i-ar scoate pe toți.
  const window = checkinWindow(t);
  if (!window || new Date() < window.opensAt) return { error: "Check-in-ul nu s-a deschis încă." };
  // Un no-show șterge participantul, iar meciurile lui dispar odată cu el.
  if (await hasPlayedMatches(tournamentId)) return { error: "Turneul a început, check-in-ul nu mai poate fi închis." };
  const result = await closeCheckin(tournamentId);
  for (const promotedId of result.promotedIds) {
    await queueRegistrationEvent("registration-promoted", promotedId).catch(logEmailFailure);
  }
  revalidateSite();
  return { ok: true };
}
