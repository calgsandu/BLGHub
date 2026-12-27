"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { tournaments } from "../../../lib/db/schema";
import { requireUser } from "../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../lib/auth/player";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import {
  checkInRegistration, confirmSlot, createEnrollment, duplicateParticipantError,
  getEnrollmentByToken, getEnrollmentForUser, leaveSlot, submitEnrollment, withdrawEnrollment,
} from "../../../lib/db/queries/enrollment";
import { checkEligibility, rosterClosedError } from "../../../lib/tournament/eligibility";
import { isCheckinOpen } from "../../../lib/tournament/checkin";
import {
  loadRegistrationEmailContext,
  logEmailFailure,
  queueRegistrationEvent,
  queueRegistrationEventFromContext,
} from "../../../lib/email/events";
import { checkPublicRateLimit } from "../../../lib/email/rate-limit";

export type EnrollActionState = { error?: string; ok?: boolean };

async function currentPlayer() {
  const user = await requireUser();
  await createOrLinkPlayer(user);
  const player = await getPlayerByUserId(user.id);
  return { user, player };
}

function enrollPath(slug: string): string {
  return `/turnee/${slug}/inscriere`;
}

export async function startEnrollment(
  _prev: EnrollActionState,
  input: { tournamentId: number; teamId?: number; rulesAccepted: boolean },
): Promise<EnrollActionState> {
  const { user, player } = await currentPlayer();
  if (!player) return { error: "Profilul nu a putut fi găsit." };
  if (!input.rulesAccepted) return { error: "Trebuie să accepți regulamentul." };

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, input.tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  if (t.status === "past" || t.status === "full") return { error: "Înscrierile sunt închise." };

  const ineligible = checkEligibility(t, player);
  if (ineligible) return { error: ineligible };

  const existing = await getEnrollmentForUser(t.id, user.id);
  if (existing) return { error: "Ai deja o înscriere la acest turneu." };

  if (t.mode === "team") {
    if (!input.teamId) return { error: "Alege echipa cu care te înscrii." };
    const myTeams = await getMyTeams(player.id);
    if (!myTeams.some((tm) => tm.id === input.teamId)) {
      return { error: "Nu ești căpitanul acestei echipe." };
    }
  }

  const duplicate = await duplicateParticipantError(t, player.id, input.teamId);
  if (duplicate) return { error: duplicate };

  // Fiecare înscriere și retragere trimite câte un email: fără limită, un cont
  // cu adresa altcuiva i-ar putea umple inboxul.
  const allowed = await checkPublicRateLimit({
    scope: "enrollment", identifiers: [`user:${user.id}`], limit: 10, windowMs: 60 * 60_000,
  });
  if (!allowed) return { error: "Prea multe înscrieri. Încearcă din nou peste o oră." };

  const regId = await createEnrollment({
    tournament: t, player, userId: user.id, userEmail: user.email, teamId: input.teamId,
  });
  if (!regId) return { error: "Ai deja o înscriere la acest turneu." };
  if (t.mode === "solo") {
    const error = await submitEnrollment(regId);
    if (error) return { error };
    await queueRegistrationEvent("registration-submitted", regId).catch(logEmailFailure);
  }

  revalidatePath(enrollPath(t.slug));
  return { ok: true };
}

export async function joinByToken(
  _prev: EnrollActionState,
  input: { token: string },
): Promise<EnrollActionState> {
  const { player } = await currentPlayer();
  if (!player) return { error: "Profilul nu a putut fi găsit." };

  const view = await getEnrollmentByToken(input.token);
  if (!view) return { error: "Link de invitație invalid sau expirat." };

  const ineligible = rosterClosedError(view.tournament) ?? checkEligibility(view.tournament, player);
  if (ineligible) return { error: ineligible };

  const err = await confirmSlot(view, player);
  if (err) return { error: err };

  revalidatePath(enrollPath(view.tournament.slug));
  return { ok: true };
}

export async function submitMyEnrollment(
  _prev: EnrollActionState,
  input: { tournamentId: number },
): Promise<EnrollActionState> {
  const { user } = await currentPlayer();
  const view = await getEnrollmentForUser(input.tournamentId, user.id);
  if (!view) return { error: "Înscriere inexistentă." };
  const err = rosterClosedError(view.tournament) ?? await submitEnrollment(view.registration.id);
  if (err) return { error: err };
  await queueRegistrationEvent("registration-submitted", view.registration.id).catch(logEmailFailure);
  revalidatePath(enrollPath(view.tournament.slug));
  return { ok: true };
}

export async function leaveMySlot(
  _prev: EnrollActionState,
  input: { token: string },
): Promise<EnrollActionState> {
  const { player } = await currentPlayer();
  if (!player) return { error: "Profilul nu a putut fi găsit." };
  const view = await getEnrollmentByToken(input.token);
  if (!view) return { error: "Înscriere inexistentă." };
  await leaveSlot(view, player.id);
  revalidatePath(enrollPath(view.tournament.slug));
  return { ok: true };
}

export async function checkInMyEnrollment(
  _prev: EnrollActionState,
  input: { tournamentId: number },
): Promise<EnrollActionState> {
  const { user } = await currentPlayer();
  const view = await getEnrollmentForUser(input.tournamentId, user.id);
  if (!view) return { error: "Înscriere inexistentă." };
  if (!isCheckinOpen(view.tournament, new Date())) {
    return { error: "Fereastra de check-in nu e deschisă." };
  }
  const err = await checkInRegistration(view.registration.id);
  if (err) return { error: err };
  await queueRegistrationEvent("checkin-confirmed", view.registration.id).catch(logEmailFailure);
  revalidatePath(enrollPath(view.tournament.slug));
  revalidatePath("/cont");
  return { ok: true };
}

export async function withdrawMyEnrollment(
  _prev: EnrollActionState,
  input: { tournamentId: number },
): Promise<EnrollActionState> {
  const { user } = await currentPlayer();
  const view = await getEnrollmentForUser(input.tournamentId, user.id);
  if (!view) return { error: "Înscriere inexistentă." };
  // Aprobată: eliberează un loc, deci trece prin admin. Respinsă sau no-show: decizia
  // organizatorilor rămâne, altfel ștergerea ar permite reînscrierea imediată.
  if (!["draft", "complete", "pending", "waitlisted"].includes(view.registration.state)) {
    return { error: "Înscrierea nu mai poate fi retrasă de aici. Scrie-ne și rezolvăm." };
  }
  const emailContext = await loadRegistrationEmailContext(view.registration.id);
  await withdrawEnrollment(view.registration.id);
  if (emailContext) {
    await queueRegistrationEventFromContext("registration-withdrawn", emailContext).catch(logEmailFailure);
  }
  revalidatePath(enrollPath(view.tournament.slug));
  return { ok: true };
}
