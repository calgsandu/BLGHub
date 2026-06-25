"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { tournamentEntries, tournaments } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";
import { computeReseed } from "../../../../lib/tournament/workspace";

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
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
  return { ok: true };
}

export async function removeEntry(entryId: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournamentEntries).where(eq(tournamentEntries.id, entryId));
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
}

export async function reseedEntries(
  tournamentId: number,
  orderedEntryIds: number[],
): Promise<{ ok: true } | { error: string }> {
  await requireAdmin();
  const rows = await db
    .select({ id: tournamentEntries.id })
    .from(tournamentEntries)
    .where(eq(tournamentEntries.tournamentId, tournamentId));
  const valid = new Set(rows.map((r) => r.id));
  if (orderedEntryIds.length !== valid.size || orderedEntryIds.some((id) => !valid.has(id))) {
    return { error: "Listă de seeding invalidă." };
  }
  // neon-http driver has no interactive transactions — sequential updates (like service.ts).
  const updates = computeReseed(orderedEntryIds);
  for (const u of updates) {
    await db.update(tournamentEntries).set({ seed: u.seed }).where(eq(tournamentEntries.id, u.entryId));
  }
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
  return { ok: true };
}
