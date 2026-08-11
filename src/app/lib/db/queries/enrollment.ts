import { and, asc, count, eq, inArray, isNull, max } from "drizzle-orm";
import { db } from "../index";
import {
  players, registrations, registrationSlots, teamMembers, teams,
  tournamentEntries, tournaments,
} from "../schema";
import type { Player, Registration, RegistrationSlot, Tournament } from "../schema";
import { canTransition, isRosterComplete, pickSlotRole, type RegState } from "../../tournament/registrationState";

export type EnrollmentView = {
  registration: Registration;
  slots: RegistrationSlot[];
  tournament: Tournament;
};

export function rosterMinFor(t: Tournament): number {
  return t.mode === "solo" ? 1 : (t.rosterMin ?? 5);
}
/** Titulari maxim (fără rezerve). */
export function rosterMaxFor(t: Tournament): number {
  return t.mode === "solo" ? 1 : (t.rosterMax ?? 5);
}
export function subsMaxFor(t: Tournament): number {
  return t.mode === "team" ? (t.subsMax ?? 2) : 0;
}

/**
 * Participantul e deja în turneu? Prinde și entry-urile adăugate direct de
 * admin (tournamentEntries), și înscrierile existente ale aceleiași echipe
 * făcute de alt user — getEnrollmentForUser verifică doar după userId.
 */
export async function duplicateParticipantError(
  t: Tournament,
  playerId: number,
  teamId?: number,
): Promise<string | null> {
  if (t.mode === "team") {
    if (!teamId) return null;
    const [entry] = await db
      .select({ id: tournamentEntries.id })
      .from(tournamentEntries)
      .where(and(eq(tournamentEntries.tournamentId, t.id), eq(tournamentEntries.teamId, teamId)));
    if (entry) return "Echipa e deja înscrisă la acest turneu.";
    const [reg] = await db
      .select({ id: registrations.id })
      .from(registrations)
      .where(and(eq(registrations.tournamentId, t.id), eq(registrations.teamId, teamId)));
    if (reg) return "Echipa are deja o înscriere la acest turneu.";
  } else {
    const [entry] = await db
      .select({ id: tournamentEntries.id })
      .from(tournamentEntries)
      .where(and(eq(tournamentEntries.tournamentId, t.id), eq(tournamentEntries.playerId, playerId)));
    if (entry) return "Ești deja înscris la acest turneu.";
  }
  return null;
}

function slotSnapshot(p: Player) {
  return {
    playerId: p.id,
    userId: p.userId,
    nickname: p.gamertag ?? p.name,
    faceitNickname: p.faceitNickname,
    faceitElo: p.faceitElo,
    faceitLevel: p.faceitSkillLevel,
    discord: p.discord,
    confirmedAt: new Date(),
  };
}

/**
 * Creează înscrierea (state=draft) + sloturile.
 * Team: slot căpitan confirmat cu snapshot; membrii activi primesc sloturi
 * neconfirmate (nickname precompletat), plafonat la rosterMax titulari + subsMax rezerve.
 * Solo: un singur slot confirmat.
 */
export async function createEnrollment(args: {
  tournament: Tournament;
  player: Player;
  userId: string;
  userEmail: string;
  teamId?: number;
}): Promise<number> {
  const { tournament: t, player, userId, userEmail, teamId } = args;

  const team = teamId
    ? (await db.select().from(teams).where(eq(teams.id, teamId)))[0]
    : undefined;

  const [reg] = await db
    .insert(registrations)
    .values({
      tournamentId: t.id,
      mode: t.mode,
      state: "draft",
      inviteToken: t.mode === "team" ? crypto.randomUUID() : null,
      userId,
      playerId: player.id,
      teamId: teamId ?? null,
      teamName: team?.name ?? null,
      teamTag: team?.tag ?? null,
      teamLogoUrl: team?.logoUrl ?? null,
      captainName: player.name,
      contactEmail: player.email ?? userEmail,
      contactPhone: player.phone ?? null,
      contactDiscord: player.discord ?? null,
      roster: [],
      rulesAccepted: true,
    })
    .returning({ id: registrations.id });

  await db.insert(registrationSlots).values({
    registrationId: reg.id,
    role: "captain",
    ...slotSnapshot(player),
  });

  if (t.mode === "team" && teamId) {
    const members = await db
      .select({ p: players, role: teamMembers.role })
      .from(teamMembers)
      .innerJoin(players, eq(teamMembers.playerId, players.id))
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.status, "active")));
    const others = members.filter((m) => m.p.id !== player.id);
    // Plafonare: căpitanul ocupă deja un slot de titular; restul membrilor
    // se copiază doar până la limitele turneului (titulari + rezerve).
    const mains = others.filter((m) => m.role !== "sub").slice(0, Math.max(0, rosterMaxFor(t) - 1));
    const subs = others.filter((m) => m.role === "sub").slice(0, subsMaxFor(t));
    const seeded = [...mains, ...subs];
    if (seeded.length > 0) {
      await db.insert(registrationSlots).values(
        seeded.map((m) => ({
          registrationId: reg.id,
          role: m.role === "captain" ? ("player" as const) : (m.role as "player" | "sub"),
          playerId: m.p.id,
          nickname: m.p.gamertag ?? m.p.name,
          faceitNickname: m.p.faceitNickname,
          // Neconfirmat: fără userId/confirmedAt până nu intră jucătorul însuși.
        })),
      );
    }
  }
  return reg.id;
}

export async function getEnrollmentForUser(
  tournamentId: number,
  userId: string,
): Promise<EnrollmentView | null> {
  const [row] = await db
    .select({ reg: registrations, t: tournaments })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(and(eq(registrations.tournamentId, tournamentId), eq(registrations.userId, userId)));
  if (!row) return null;
  return withSlots(row.reg as Registration, row.t);
}

/** Înscrierea în care userul e într-un slot confirmat (nu e el creatorul). */
export async function getEnrollmentForMember(
  tournamentId: number,
  userId: string,
): Promise<EnrollmentView | null> {
  const rows = await db
    .select({ reg: registrations, t: tournaments, slotUser: registrationSlots.userId })
    .from(registrationSlots)
    .innerJoin(registrations, eq(registrationSlots.registrationId, registrations.id))
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(and(eq(registrations.tournamentId, tournamentId), eq(registrationSlots.userId, userId)));
  const row = rows[0];
  if (!row) return null;
  return withSlots(row.reg as Registration, row.t);
}

export async function getEnrollmentByToken(token: string): Promise<EnrollmentView | null> {
  const [row] = await db
    .select({ reg: registrations, t: tournaments })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(eq(registrations.inviteToken, token));
  if (!row) return null;
  return withSlots(row.reg as Registration, row.t);
}

async function withSlots(reg: Registration, t: Tournament): Promise<EnrollmentView> {
  const slots = await db
    .select()
    .from(registrationSlots)
    .where(eq(registrationSlots.registrationId, reg.id))
    .orderBy(asc(registrationSlots.id));
  return { registration: reg, slots, tournament: t };
}

/**
 * Confirmă un slot pentru player: slotul lui pre-populat (playerId match),
 * altfel primul slot gol, altfel unul nou dacă mai e loc.
 */
export async function confirmSlot(view: EnrollmentView, player: Player): Promise<string | null> {
  const { registration: reg, slots, tournament: t } = view;
  if (!["draft", "complete"].includes(reg.state)) return "Rosterul e blocat pentru această înscriere.";
  if (slots.some((s) => s.userId === player.userId && s.confirmedAt)) return null; // deja confirmat

  const mine = slots.find((s) => s.playerId === player.id && !s.confirmedAt);
  const empty = slots.find((s) => !s.playerId && !s.confirmedAt);
  const target = mine ?? empty;

  if (target) {
    await db.update(registrationSlots).set(slotSnapshot(player)).where(eq(registrationSlots.id, target.id));
  } else {
    const titulari = slots.filter((s) => s.role !== "sub").length;
    const role = pickSlotRole(titulari, slots.length - titulari, rosterMaxFor(t), subsMaxFor(t));
    if (!role) return "Rosterul e plin.";
    await db.insert(registrationSlots).values({ registrationId: reg.id, role, ...slotSnapshot(player) });
  }
  await syncCompleteness(reg.id, t);
  return null;
}

export async function leaveSlot(view: EnrollmentView, playerId: number): Promise<void> {
  const { registration: reg, tournament: t } = view;
  if (!["draft", "complete"].includes(reg.state)) return;
  await db
    .delete(registrationSlots)
    .where(and(eq(registrationSlots.registrationId, reg.id), eq(registrationSlots.playerId, playerId)));
  await syncCompleteness(reg.id, t);
}

/** draft ↔ complete după numărul de sloturi confirmate. */
async function syncCompleteness(registrationId: number, t: Tournament): Promise<void> {
  const slots = await db
    .select({ confirmedAt: registrationSlots.confirmedAt, role: registrationSlots.role })
    .from(registrationSlots)
    .where(eq(registrationSlots.registrationId, registrationId));
  const confirmedTitulari = slots.filter((s) => s.confirmedAt && s.role !== "sub").length;
  const complete = isRosterComplete(confirmedTitulari, rosterMinFor(t));
  const [reg] = await db
    .select({ state: registrations.state })
    .from(registrations)
    .where(eq(registrations.id, registrationId));
  const target: RegState = complete ? "complete" : "draft";
  if (reg && reg.state !== target && canTransition(reg.state as RegState, target)) {
    await db.update(registrations).set({ state: target }).where(eq(registrations.id, registrationId));
  }
}

export async function submitEnrollment(registrationId: number): Promise<string | null> {
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, registrationId));
  if (!reg) return "Înscriere inexistentă.";
  if (!canTransition(reg.state as RegState, "pending")) {
    return reg.state === "draft"
      ? "Rosterul nu e complet încă."
      : "Înscrierea a fost deja trimisă.";
  }
  await db
    .update(registrations)
    .set({ state: "pending", status: "pending" })
    .where(eq(registrations.id, registrationId));
  return null;
}

export async function withdrawEnrollment(registrationId: number): Promise<void> {
  await db.delete(registrations).where(eq(registrations.id, registrationId));
}

/** Nr. de înscrieri care ocupă sloturi (approved sau checked_in). */
export async function countOccupiedSlots(tournamentId: number): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(registrations)
    .where(and(
      eq(registrations.tournamentId, tournamentId),
      inArray(registrations.state, ["approved", "checked_in"]),
    ));
  return row?.n ?? 0;
}

export async function hasFreeSlot(tournamentId: number): Promise<boolean> {
  const [t] = await db
    .select({ maxSlots: tournaments.maxSlots })
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId));
  if (!t?.maxSlots) return true; // fără limită
  return (await countOccupiedSlots(tournamentId)) < t.maxSlots;
}

/** Entry în turneu pentru o înscriere din fluxul nou (teamId/playerId setate). */
export async function createEntryForRegistration(
  reg: Pick<Registration, "id" | "mode" | "tournamentId" | "teamId" | "playerId">,
): Promise<number | null> {
  const participant = reg.mode === "team" ? { teamId: reg.teamId } : { playerId: reg.playerId };
  if (!participant.teamId && !participant.playerId) return null;
  try {
    const [entry] = await db
      .insert(tournamentEntries)
      .values({ tournamentId: reg.tournamentId, ...participant })
      .returning({ id: tournamentEntries.id });
    return entry.id;
  } catch {
    return null; // duplicat — deja are entry
  }
}

export async function markApproved(registrationId: number, entryId: number): Promise<void> {
  await db
    .update(registrations)
    .set({
      state: "approved", status: "approved", approvedEntryId: entryId,
      waitlistPosition: null, reviewedAt: new Date(), rejectReason: null,
    })
    .where(eq(registrations.id, registrationId));
}

/** Pune înscrierea pe lista de așteptare, la coadă. */
export async function markWaitlisted(registrationId: number, tournamentId: number): Promise<number> {
  const [row] = await db
    .select({ maxPos: max(registrations.waitlistPosition) })
    .from(registrations)
    .where(and(eq(registrations.tournamentId, tournamentId), eq(registrations.state, "waitlisted")));
  const position = (row?.maxPos ?? 0) + 1;
  await db
    .update(registrations)
    .set({ state: "waitlisted", waitlistPosition: position, reviewedAt: new Date() })
    .where(eq(registrations.id, registrationId));
  return position;
}

/** Prima înscriere din waitlist devine approved (dacă mai e loc). */
export async function promoteFromWaitlist(tournamentId: number): Promise<number | null> {
  if (!(await hasFreeSlot(tournamentId))) return null;
  const [next] = await db
    .select()
    .from(registrations)
    .where(and(eq(registrations.tournamentId, tournamentId), eq(registrations.state, "waitlisted")))
    .orderBy(asc(registrations.waitlistPosition))
    .limit(1);
  if (!next) return null;
  const entryId = await createEntryForRegistration(next as Registration);
  if (!entryId) return null;
  await markApproved(next.id, entryId);
  return next.id;
}

export async function checkInRegistration(registrationId: number): Promise<string | null> {
  const [reg] = await db.select().from(registrations).where(eq(registrations.id, registrationId));
  if (!reg) return "Înscriere inexistentă.";
  if (reg.state === "checked_in") return null; // idempotent
  if (!canTransition(reg.state as RegState, "checked_in")) return "Înscrierea nu e aprobată.";
  await db
    .update(registrations)
    .set({ state: "checked_in", checkedInAt: new Date() })
    .where(eq(registrations.id, registrationId));
  return null;
}

/**
 * Închide check-in-ul: approved fără check-in → no_show (entry șters),
 * apoi promovează waitlist-ul pentru fiecare loc eliberat.
 */
export async function closeCheckin(tournamentId: number): Promise<{ noShows: number; promoted: number; promotedIds: number[] }> {
  const noShows = await db
    .select()
    .from(registrations)
    .where(and(
      eq(registrations.tournamentId, tournamentId),
      eq(registrations.state, "approved"),
      isNull(registrations.checkedInAt),
    ));
  for (const reg of noShows) {
    if (reg.approvedEntryId) {
      await db.delete(tournamentEntries).where(eq(tournamentEntries.id, reg.approvedEntryId));
    }
    await db
      .update(registrations)
      .set({ state: "no_show", approvedEntryId: null })
      .where(eq(registrations.id, reg.id));
  }
  let promoted = 0;
  const promotedIds: number[] = [];
  while (true) {
    const promotedId = await promoteFromWaitlist(tournamentId);
    if (!promotedId) break;
    promoted++;
    promotedIds.push(promotedId);
  }
  return { noShows: noShows.length, promoted, promotedIds };
}
