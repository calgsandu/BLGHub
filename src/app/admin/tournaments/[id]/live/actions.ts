"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { matches, commentary } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

function rp(tournamentId: number) {
  revalidatePath(`/admin/tournaments/${tournamentId}/live`);
}

export async function setMatchLive(matchId: number, tournamentId: number, live: boolean): Promise<void> {
  await requireAdmin();
  const [m] = await db.select({ status: matches.status }).from(matches).where(eq(matches.id, matchId));
  if (!m || m.status === "done") return;
  await db.update(matches).set({ status: live ? "live" : "pending" }).where(eq(matches.id, matchId));
  rp(tournamentId);
}

export async function setMatchStream(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const url = (fd.get("streamUrl") as string | null)?.trim() ?? "";
  await db.update(matches).set({ streamUrl: url || null }).where(eq(matches.id, matchId));
  rp(tournamentId);
  return { ok: true };
}

export async function addCommentary(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const body = parseRequired(fd, "body");
  if (!body) return { error: "Scrie un comentariu." };
  const kind = (parseRequired(fd, "kind") || "info") as "info" | "score" | "highlight";
  await db.insert(commentary).values({ matchId, body, kind, author: "Admin" });
  rp(tournamentId);
  return { ok: true };
}

export async function deleteCommentary(id: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(commentary).where(eq(commentary.id, id));
  rp(tournamentId);
}
