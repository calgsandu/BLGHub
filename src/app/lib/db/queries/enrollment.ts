import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "../index";
import {
  players, registrations, registrationSlots, teamMembers, teams, tournaments,
} from "../schema";
import type { Player, Registration, RegistrationSlot, Tournament } from "../schema";
import { canTransition, isRosterComplete, type RegState } from "../../tournament/registrationState";

export type EnrollmentView = {
  registration: Registration;
  slots: RegistrationSlot[];
  tournament: Tournament;
};

export function rosterMinFor(t: Tournament): number {
  return t.mode === "solo" ? 1 : (t.rosterMin ?? 5);
}
export function rosterMaxFor(t: Tournament): number {
  const base = t.mode === "solo" ? 1 : (t.rosterMax ?? 5);
  return base + (t.mode === "team" ? (t.subsMax ?? 2) : 0);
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
 * neconfirmate (nickname precompletat); restul până la rosterMax rămân goale.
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
    if (others.length > 0) {
      await db.insert(registrationSlots).values(
        others.map((m) => ({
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
    if (slots.length >= rosterMaxFor(t)) return "Rosterul e plin.";
    await db.insert(registrationSlots).values({ registrationId: reg.id, role: "player", ...slotSnapshot(player) });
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
