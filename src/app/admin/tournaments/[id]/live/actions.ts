"use server";
import { revalidatePath } from "next/cache";
import { revalidateSite } from "../../../../lib/revalidate";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { matches, matchParticipants, commentary } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { recordMatchResult, reopenMatch } from "../../../../lib/tournament/service";
import { youtubeIdFromUrl } from "../../../../lib/tournament/live";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

function rp(tournamentId: number) {
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
}

/** Live score adjustment (+/-) — repeatable while the match is not done. */
export async function bumpScore(matchId: number, tournamentId: number, slot: number, delta: number): Promise<void> {
  await requireAdmin();
  const [m] = await db.select({ status: matches.status }).from(matches).where(eq(matches.id, matchId));
  if (!m || m.status === "done") return;
  await db.update(matchParticipants)
    .set({ score: sql`greatest(0, coalesce(${matchParticipants.score}, 0) + ${delta})` })
    .where(and(eq(matchParticipants.matchId, matchId), eq(matchParticipants.slot, slot)));
  rp(tournamentId);
}

/** Type the exact score directly (e.g. 215 : 316) — alternative to the ± buttons. */
export async function setExactScore(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const [m] = await db.select({ status: matches.status }).from(matches).where(eq(matches.id, matchId));
  if (!m || m.status === "done") return { error: "Meciul e deja finalizat." };
  const a = Number(parseRequired(fd, "scoreA"));
  const b = Number(parseRequired(fd, "scoreB"));
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return { error: "Scor invalid." };
  await db.update(matchParticipants).set({ score: a })
    .where(and(eq(matchParticipants.matchId, matchId), eq(matchParticipants.slot, 1)));
  await db.update(matchParticipants).set({ score: b })
    .where(and(eq(matchParticipants.matchId, matchId), eq(matchParticipants.slot, 2)));
  rp(tournamentId);
  return { ok: true };
}

/** Locks in the current live score: marks the match done and advances the bracket. */
export async function finalizeMatch(matchId: number, tournamentId: number, _prev: ActionState): Promise<ActionState> {
  await requireAdmin();
  const parts = await db.select().from(matchParticipants).where(eq(matchParticipants.matchId, matchId));
  const sa = parts.find((p) => p.slot === 1)?.score ?? 0;
  const sb = parts.find((p) => p.slot === 2)?.score ?? 0;
  const res = await recordMatchResult(matchId, sa, sb);
  if (!res.ok) return { error: res.error };
  rp(tournamentId);
  revalidateSite();
  return { ok: true };
}

/** Winner-only tournaments: declare the winner directly, no score involved. */
export async function declareWinner(matchId: number, tournamentId: number, slot: number, _prev: ActionState): Promise<ActionState> {
  await requireAdmin();
  const res = await recordMatchResult(matchId, slot === 1 ? 1 : 0, slot === 2 ? 1 : 0);
  if (!res.ok) return { error: res.error };
  rp(tournamentId);
  revalidateSite();
  return { ok: true };
}

/** Rezultat trecut greșit: meciul se redeschide cu scorul lui, cât timp următorul n-a început. */
export async function reopenMatchAction(matchId: number, tournamentId: number, _prev: ActionState): Promise<ActionState> {
  await requireAdmin();
  const res = await reopenMatch(matchId);
  if (!res.ok) return { error: res.error };
  rp(tournamentId);
  revalidateSite();
  return {};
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
  if (url && !youtubeIdFromUrl(url)) return { error: "Site-ul arată doar streamuri YouTube. Pune un link youtube.com sau youtu.be." };
  await db.update(matches).set({ streamUrl: url || null }).where(eq(matches.id, matchId));
  rp(tournamentId);
  return { ok: true };
}

export async function addCommentary(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const body = parseRequired(fd, "body");
  if (!body) return { error: "Scrie un comentariu." };
  const kind = (["score", "highlight"] as const).find((k) => k === parseRequired(fd, "kind")) ?? "info";
  await db.insert(commentary).values({ matchId, body, kind, author: "Admin" });
  rp(tournamentId);
  return { ok: true };
}

export async function deleteCommentary(id: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(commentary).where(eq(commentary.id, id));
  rp(tournamentId);
}
