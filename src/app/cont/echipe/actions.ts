"use server";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../../lib/db/index";
import { teams, teamMembers, players } from "../../lib/db/schema";
import { requireUser } from "../../lib/auth/session";
import { getMyTeams, getPlayerByUserId } from "../../lib/db/queries/account";
import { logEmailFailure, queueTeamInvitation } from "../../lib/email/events";
import { checkPublicRateLimit } from "../../lib/email/rate-limit";

export type TeamActionState = { error?: string; ok?: boolean };

const MAX_TEAMS = 10;
const TOO_MANY = "Prea multe modificări. Încearcă din nou peste o oră.";

function allowTeamEdit(playerId: number): Promise<boolean> {
  return checkPublicRateLimit({
    scope: "team-edit", identifiers: [`player:${playerId}`], limit: 20, windowMs: 60 * 60_000,
  });
}

/**
 * Logo-ul vine doar din uploadul nostru: un URL străin ar vedea IP-ul fiecărui
 * vizitator și și-ar putea schimba imaginea după ce a fost acceptată.
 */
function isOwnLogo(url: string): boolean {
  const file = url.split(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`)[1];
  return /^v\d+\/blghub\/teams\/[\w-]+\.\w+$/.test(file ?? "");
}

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
  if (name.length > 80) return { error: "Numele echipei are maxim 80 de caractere." };
  if (tag.length > 5) return { error: "Tagul are maxim 5 caractere." };
  if (logoUrl && !isOwnLogo(logoUrl)) return { error: "Încarcă logo-ul din formular." };
  if (!(await allowTeamEdit(player.id))) return { error: TOO_MANY };
  if ((await getMyTeams(player.id)).length >= MAX_TEAMS) {
    return { error: `Poți fi căpitan la cel mult ${MAX_TEAMS} echipe.` };
  }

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

export async function updateTeamLogo(
  teamId: number,
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return { error: "Profil negăsit." };

  const [team] = await db.select({ captainPlayerId: teams.captainPlayerId, logoUrl: teams.logoUrl }).from(teams).where(eq(teams.id, teamId));
  if (!team) return { error: "Echipă inexistentă." };
  if (team.captainPlayerId !== captain.id) return { error: "Doar căpitanul poate schimba logo-ul." };

  const logoUrl = String(formData.get("logoUrl") ?? "").trim();
  if (logoUrl === (team.logoUrl ?? "")) return { ok: true };
  if (logoUrl && !isOwnLogo(logoUrl)) return { error: "Încarcă logo-ul din formular." };
  if (!(await allowTeamEdit(captain.id))) return { error: TOO_MANY };
  await db.update(teams).set({ logoUrl: logoUrl || null }).where(eq(teams.id, teamId));

  // Restul site-ului (bracket, clasament) prinde logo-ul la următorul ISR, sub un minut.
  revalidatePath("/cont/echipe");
  revalidatePath(`/cont/echipe/${teamId}`);
  revalidatePath(`/echipe/${teamId}`);
  return { ok: true };
}

export async function inviteMember(teamId: number, email: string): Promise<TeamActionState> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return { error: "Profil negăsit." };

  const [team] = await db
    .select({ captainPlayerId: teams.captainPlayerId, name: teams.name })
    .from(teams)
    .where(eq(teams.id, teamId));
  if (!team) return { error: "Echipă inexistentă." };
  if (team.captainPlayerId !== captain.id) return { error: "Doar căpitanul poate invita membri." };

  // Răspunsul spune dacă un email are sau nu cont, deci formularul e un oracol de
  // enumerare. Căpitanii au nevoie de mesajul explicit, așa că îl păstrăm și
  // limităm în schimb debitul: 10 verificări/oră nu se pot folosi la scrapat.
  const allowed = await checkPublicRateLimit({
    scope: "team-invite",
    identifiers: [`player:${captain.id}`],
    limit: 10,
    windowMs: 60 * 60_000,
  });
  if (!allowed) return { error: "Prea multe invitații. Încearcă din nou peste o oră." };

  const [target] = await db
    .select({ id: players.id, name: players.name, email: players.email })
    .from(players)
    .where(eq(players.email, email.trim().toLowerCase()));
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

  if (target.email) {
    await queueTeamInvitation({
      teamId,
      teamName: team.name,
      recipientPlayerId: target.id,
      recipient: target.email,
      recipientName: target.name,
    }).catch(logEmailFailure);
  }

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
