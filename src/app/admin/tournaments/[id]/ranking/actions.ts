"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";
import { recalcTournamentRanking } from "../../../../lib/ranking/service";

export async function recalcRanking(tournamentId: number): Promise<void> {
  await requireAdmin();
  const res = await recalcTournamentRanking(tournamentId);
  revalidatePath(`/admin/tournaments/${tournamentId}/ranking`);
  revalidatePath("/clasament");
  revalidatePath("/");
  redirect(`/admin/tournaments/${tournamentId}/ranking?recalc=${res.ok ? res.awarded : "err"}`);
}
