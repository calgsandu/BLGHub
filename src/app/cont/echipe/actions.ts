"use server";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../../lib/db/index";
import { teams, teamMembers, players } from "../../lib/db/schema";
import { requireUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";

export type TeamActionState = { error?: string; ok?: boolean };

export async function createTeam(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profil negăsit. Înregistrează-te mai întâi." };

  const name = String(formData.get("name") ?? "").trim();
  const tag = String(formData.get("tag") ?? "").trim();
  const logoUrl = String(formData.get("logoUrl") ?? "").trim();
  if (!name) return { error: "Numele echipei e obligatoriu." };

  const [team] = await db
    .insert(teams)
    .values({ name, tag: tag || null, logoUrl: logoUrl || null, captainPlayerId: player.id })
    .returning({ id: teams.id });

  // Căpitanul = primul membru activ
  await db.insert(teamMembers).values({
    teamId: team.id,
    playerId: player.id,
    role: "captain",
    status: "active",
  });

  revalidatePath("/cont/echipe");
  redirect(`/cont/echipe/${team.id}`);
}

export async function inviteMember(teamId: number, email: string): Promise<TeamActionState> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return { error: "Profil negăsit." };

  const [team] = await db.select({ captainPlayerId: teams.captainPlayerId }).from(teams).where(eq(teams.id, teamId));
  if (!team) return { error: "Echipă inexistentă." };
  if (team.captainPlayerId !== captain.id) return { error: "Doar căpitanul poate invita membri." };

  const [target] = await db.select({ id: players.id }).from(players).where(eq(players.email, email.trim().toLowerCase()));
  if (!target) return { error: "Nu există cont cu acest email. Userul trebuie să-și creeze cont mai întâi." };

  const [existing] = await db
    .select({ status: teamMembers.status })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, target.id)));
  if (existing) return { error: existing.status === "invited" ? "Deja invitat." : "Deja în echipă." };

  await db.insert(teamMembers).values({
    teamId,
    playerId: target.id,
    role: "player",
    status: "invited",
  });

  revalidatePath(`/cont/echipe/${teamId}`);
  return { ok: true };
}

// accept/decline/remove are used as plain <form action> with bound args, so they
// take a trailing FormData (ignored) and return void per React's form-action type.
export async function acceptInvite(teamId: number, _formData?: FormData): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;

  await db
    .update(teamMembers)
    .set({ status: "active" })
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, player.id), eq(teamMembers.status, "invited")));

  revalidatePath("/cont");
  revalidatePath("/cont/echipe");
  revalidatePath(`/cont/echipe/${teamId}`);
}

export async function declineInvite(teamId: number, _formData?: FormData): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;

  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, player.id), eq(teamMembers.status, "invited")));

  revalidatePath("/cont");
  revalidatePath("/cont/echipe");
}

export async function removeMember(teamId: number, memberId: number, _formData?: FormData): Promise<void> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return;

  const [team] = await db.select({ captainPlayerId: teams.captainPlayerId }).from(teams).where(eq(teams.id, teamId));
  if (!team || team.captainPlayerId !== captain.id) return;
  if (memberId === captain.id) return; // căpitanul nu se poate scoate singur

  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, memberId)));

  revalidatePath(`/cont/echipe/${teamId}`);
}
