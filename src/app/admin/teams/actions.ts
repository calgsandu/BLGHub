"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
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
  revalidatePath("/admin/teams");
  redirect("/admin/teams");
}

export async function updateTeam(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const t = readTeam(fd);
  if (!t.name) return { error: "Numele este obligatoriu." };
  await db.update(teams).set(t).where(eq(teams.id, id));
  revalidatePath("/admin/teams");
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
  revalidatePath("/admin/teams");
  redirect("/admin/teams");
}

export async function setTeamMembers(teamId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const ids = fd.getAll("playerId").map((v) => Number(v)).filter((n) => Number.isInteger(n));
  await db.delete(teamMembers).where(eq(teamMembers.teamId, teamId));
  if (ids.length) await db.insert(teamMembers).values(ids.map((playerId) => ({ teamId, playerId })));
  revalidatePath(`/admin/teams/${teamId}`);
  return { ok: true };
}
