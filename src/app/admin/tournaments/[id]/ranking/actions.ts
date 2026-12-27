"use server";
import { revalidateSite } from "../../../../lib/revalidate";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import { recalcTournamentRanking } from "../../../../lib/ranking/service";

export async function recalcRanking(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await recalcTournamentRanking(tournamentId);
  revalidateSite();
  redirect(`/admin/tournaments/${tournamentId}/bracket?${res.ok ? `recalc=${res.awarded}` : `error=${encodeURIComponent(res.error)}`}`);
}
