"use server";
import { revalidateSite } from "../../../../lib/revalidate";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { registrations, tournamentEntries, tournaments } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState, isUniqueViolation } from "../../../../lib/admin/validation";
import { hasPlayedMatches } from "../../../../lib/tournament/service";
import { rejectRegistration } from "../../../registrations/actions";

export async function addEntry(tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  const playerRaw = parseRequired(fd, "playerId");
  const teamRaw = parseRequired(fd, "teamId");
  if (t.mode === "team" && !teamRaw) return { error: "Alege o echipă." };
  if (t.mode === "solo" && !playerRaw) return { error: "Alege un jucător." };
  const seedRaw = parseRequired(fd, "seed");
  try {
    await db.insert(tournamentEntries).values({
      tournamentId,
      playerId: t.mode === "solo" ? Number(playerRaw) : null,
      teamId: t.mode === "team" ? Number(teamRaw) : null,
      seed: seedRaw ? Number(seedRaw) : null,
    });
  } catch (e) {
    return { error: isUniqueViolation(e) ? "Participantul e deja înscris." : "Nu s-a putut adăuga." };
  }
  revalidateSite();
  return { ok: true };
}

export async function removeEntry(entryId: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  const fail = (error: string) => redirect(`/admin/tournaments/${tournamentId}/bracket?error=${encodeURIComponent(error)}`);
  if (await hasPlayedMatches(tournamentId)) fail("Turneul a început, participanții nu mai pot fi eliminați.");
  // Venit dintr-o înscriere: iese pe acolo, ca să primească email și să intre următorul din așteptare.
  const [reg] = await db.select({ id: registrations.id }).from(registrations).where(eq(registrations.approvedEntryId, entryId));
  if (reg) {
    const res = await rejectRegistration(reg.id, "Retras din turneu de organizatori.");
    if (res.error) fail(res.error);
  } else {
    await db.delete(tournamentEntries).where(and(eq(tournamentEntries.id, entryId), eq(tournamentEntries.tournamentId, tournamentId)));
  }
  revalidateSite();
}
