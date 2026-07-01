"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import {
  assignBracketSlot,
  finalizeBracketSlots,
  generateBracket,
  generateEmptyBracket,
  randomizeBracketSlots,
  recordMatchResult,
  recordLobbyResult,
} from "../../../../lib/tournament/service";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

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

export async function assignBracketSlotAction(
  tournamentId: number,
  matchId: number,
  slot: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const raw = parseRequired(fd, "entryId");
  const entryId = raw ? Number(raw) : null;
  if (entryId != null && !Number.isInteger(entryId)) return { error: "Participant invalid." };
  const res = await assignBracketSlot(tournamentId, matchId, slot, entryId);
  if (!res.ok) return { error: res.error };
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
  return { ok: true };
}

export async function recordResultAction(
  matchId: number,
  tournamentId: number,
  _prev: ActionState,
  fd: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const a = Number(parseRequired(fd, "scoreA"));
  const b = Number(parseRequired(fd, "scoreB"));
  if (Number.isNaN(a) || Number.isNaN(b)) return { error: "Scor invalid." };
  const res = await recordMatchResult(matchId, a, b);
  if (!res.ok) return { error: res.error };
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
  return { ok: true };
}
