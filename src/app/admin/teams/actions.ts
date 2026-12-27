"use server";
import { revalidateSite } from "../../lib/revalidate";
import { redirect } from "next/navigation";
import { and, eq, notInArray } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { teams, teamMembers } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

function readTeam(fd: FormData) {
  return {
    name: parseRequired(fd, "name"),
    tag: parseRequired(fd, "tag") || null,
    logoUrl: parseRequired(fd, "logoUrl") || null,
  };
}

export async function createTeam(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const t = readTeam(fd);
  if (!t.name) return { error: "Numele este obligatoriu." };
  await db.insert(teams).values(t);
  revalidateSite();
  redirect("/admin/teams");
}

export async function updateTeam(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const t = readTeam(fd);
  if (!t.name) return { error: "Numele este obligatoriu." };
  await db.update(teams).set(t).where(eq(teams.id, id));
  revalidateSite();
  redirect("/admin/teams");
}

export async function deleteTeam(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(teams).where(eq(teams.id, id));
  } catch {
    // FK violation: team referenced as tournament winner
    redirect("/admin/teams?error=in-use");
  }
  revalidateSite();
  redirect("/admin/teams");
}

export async function setTeamMembers(teamId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const ids = fd.getAll("playerId").map((v) => Number(v)).filter((n) => Number.isInteger(n));
  // Cine rămâne își păstrează rolul (căpitan, rezervă) și starea invitației.
  await db.delete(teamMembers).where(and(
    eq(teamMembers.teamId, teamId),
    ids.length ? notInArray(teamMembers.playerId, ids) : undefined,
  ));
  if (ids.length) {
    await db.insert(teamMembers).values(ids.map((playerId) => ({ teamId, playerId }))).onConflictDoNothing();
  }
  revalidateSite();
  return { ok: true };
}
