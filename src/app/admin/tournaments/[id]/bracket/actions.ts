"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import { generateBracket, recordMatchResult } from "../../../../lib/tournament/service";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

export async function generateBracketAction(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await generateBracket(tournamentId);
  const base = `/admin/tournaments/${tournamentId}/bracket`;
  if (!res.ok) redirect(`${base}?error=${encodeURIComponent(res.error)}`);
  revalidatePath(base);
  redirect(base);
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
