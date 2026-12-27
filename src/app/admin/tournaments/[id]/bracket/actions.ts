"use server";

import { revalidateSite } from "../../../../lib/revalidate";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import {
  finalizeBracketSlots,
  generateBracket,
  generateEmptyBracket,
  hasPlayedMatches,
  moveEntryToSlot,
  randomizeBracketSlots,
  recordLobbyResult,
} from "../../../../lib/tournament/service";
import { type ActionState } from "../../../../lib/admin/validation";
import { seedByElo } from "../../../../lib/tournament/seeding";
import { db, writeAll } from "../../../../lib/db/index";
import { players, teamMembers, tournamentEntries } from "../../../../lib/db/schema";
import { and, eq, inArray } from "drizzle-orm";

/** Seed automat după elo-ul FACEIT mediu (echipă = media membrilor activi). */
export async function seedByEloAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const entries = await db
    .select({ id: tournamentEntries.id, playerId: tournamentEntries.playerId, teamId: tournamentEntries.teamId })
    .from(tournamentEntries)
    .where(eq(tournamentEntries.tournamentId, tournamentId));

  const teamIds = entries.map((e) => e.teamId).filter((x): x is number => x != null);
  const playerIds = entries.map((e) => e.playerId).filter((x): x is number => x != null);

  const teamElos = new Map<number, number[]>();
  if (teamIds.length > 0) {
    const rows = await db
      .select({ teamId: teamMembers.teamId, elo: players.faceitElo })
      .from(teamMembers)
      .innerJoin(players, eq(teamMembers.playerId, players.id))
      .where(and(inArray(teamMembers.teamId, teamIds), eq(teamMembers.status, "active")));
    for (const r of rows) {
      if (r.elo == null) continue;
      teamElos.set(r.teamId, [...(teamElos.get(r.teamId) ?? []), r.elo]);
    }
  }
  const soloElos = new Map<number, number>();
  if (playerIds.length > 0) {
    const rows = await db
      .select({ id: players.id, elo: players.faceitElo })
      .from(players)
      .where(inArray(players.id, playerIds));
    for (const r of rows) if (r.elo != null) soloElos.set(r.id, r.elo);
  }

  const seeded = seedByElo(entries.map((e) => {
    const elos = e.teamId != null ? (teamElos.get(e.teamId) ?? []) : [];
    const avg = e.teamId != null
      ? (elos.length ? Math.round(elos.reduce((s, x) => s + x, 0) / elos.length) : null)
      : (e.playerId != null ? (soloElos.get(e.playerId) ?? null) : null);
    return { entryId: e.id, avgElo: avg };
  }));
  await writeAll(seeded.map((s) => (
    db.update(tournamentEntries).set({ seed: s.seed }).where(eq(tournamentEntries.id, s.entryId))
  )));
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  revalidateSite();
  redirect(base);
}

export async function recordLobbyAction(
  matchId: number, tournamentId: number, _prev: ActionState, fd: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const placements: { slot: number; placement: number }[] = [];
  for (const [k, v] of fd.entries()) {
    if (!k.startsWith("place_")) continue;
    const slot = Number(k.slice("place_".length));
    const placement = Number(v);
    if (!Number.isInteger(slot) || !Number.isInteger(placement)) return { error: "Plasament invalid." };
    placements.push({ slot, placement });
  }
  const res = await recordLobbyResult(matchId, placements);
  if (!res.ok) return { error: res.error };
  revalidateSite();
  return { ok: true };
}

/** Regenerarea șterge tot ce s-a jucat: doar din butonul care întreabă întâi. */
async function refuseToWipe(tournamentId: number, wipe: unknown): Promise<void> {
  // Fără al doilea parametru, un formular pune aici FormData, deci comparația e strictă.
  if (wipe === true || !(await hasPlayedMatches(tournamentId))) return;
  const error = "Turneul are deja rezultate. Reîncarcă pagina dacă vrei să le ștergi.";
  redirect(`/admin/tournaments/${tournamentId}/bracket?error=${encodeURIComponent(error)}`);
}

export async function generateBracketAction(tournamentId: number, wipe?: unknown): Promise<void> {
  await requireAdmin();
  await refuseToWipe(tournamentId, wipe);
  const res = await generateBracket(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidateSite();
  redirect(base);
}

export async function generateEmptyBracketAction(tournamentId: number, wipe?: unknown): Promise<void> {
  await requireAdmin();
  await refuseToWipe(tournamentId, wipe);
  const res = await generateEmptyBracket(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidateSite();
  redirect(base);
}

export async function randomizeBracketSlotsAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await randomizeBracketSlots(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidateSite();
  redirect(base);
}

export async function finalizeBracketSlotsAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await finalizeBracketSlots(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidateSite();
  redirect(base);
}

/** Drag & drop: place an entry in a round-1 slot, or back into the pool (target null). */
export async function moveBracketEntryAction(
  tournamentId: number,
  entryId: number,
  target: { matchId: number; slot: number } | null,
): Promise<ActionState> {
  await requireAdmin();
  if (!Number.isInteger(entryId)) return { error: "Participant invalid." };
  const res = await moveEntryToSlot(tournamentId, entryId, target);
  if (!res.ok) return { error: res.error };
  revalidateSite();
  return { ok: true };
}
