"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import {
  finalizeBracketSlots,
  generateBracket,
  generateEmptyBracket,
  moveEntryToSlot,
  randomizeBracketSlots,
  recordLobbyResult,
} from "../../../../lib/tournament/service";
import { type ActionState } from "../../../../lib/admin/validation";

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
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
  return { ok: true };
}

export async function generateBracketAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await generateBracket(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidatePath(base);
  redirect(base);
}

export async function generateEmptyBracketAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await generateEmptyBracket(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidatePath(base);
  redirect(base);
}

export async function randomizeBracketSlotsAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await randomizeBracketSlots(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidatePath(base);
  redirect(base);
}

export async function finalizeBracketSlotsAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await finalizeBracketSlots(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidatePath(base);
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
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
  return { ok: true };
}
