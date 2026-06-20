"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { tournamentEntries, tournaments } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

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
    return { error: /unique|duplicate/i.test(String(e)) ? "Participantul e deja înscris." : "Nu s-a putut adăuga." };
  }
  revalidatePath(`/admin/tournaments/${tournamentId}/entries`);
  return { ok: true };
}

export async function removeEntry(entryId: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournamentEntries).where(eq(tournamentEntries.id, entryId));
  revalidatePath(`/admin/tournaments/${tournamentId}/entries`);
}
