"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth/session";
import { normalizeAvatarConfig } from "../lib/avatar";
import { getPlayer } from "../lib/faceit/client";
import {
  getPlayerByUserId, updatePlayerAvatarConfig, updatePlayerProfile, updateNotificationsSeenAt,
  updatePlayerFaceit, updatePlayerDiscord,
} from "../lib/db/queries/account";
import { saveEmailPreferences } from "../lib/email/preferences";

export type AvatarActionState = { error?: string; ok?: boolean };
export type ProfileActionState = { error?: string; ok?: boolean };
export type EmailPreferencesActionState = { error?: string; ok?: boolean };

export async function saveAvatarConfig(
  _prev: AvatarActionState,
  formData: FormData,
): Promise<AvatarActionState> {
  try {
    const user = await requireUser();
    const player = await getPlayerByUserId(user.id);
    if (!player) return { error: "Profil negăsit." };

    const avatarConfig = normalizeAvatarConfig({
      skin: formData.get("skin"),
      hair: formData.get("hair"),
      hairColor: formData.get("hairColor"),
      eyes: formData.get("eyes"),
      gear: formData.get("gear"),
      jersey: formData.get("jersey"),
      background: formData.get("background"),
    });

    await updatePlayerAvatarConfig(player.id, avatarConfig);
    revalidatePath("/cont");
    revalidatePath("/cont/avatar");
    return { ok: true };
  } catch (error) {
    console.error("saveAvatarConfig failed", error);
    return { error: "Avatarul nu a putut fi salvat. Încearcă din nou." };
  }
}

export async function updateProfile(
  _prev: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  try {
    const user = await requireUser();
    const player = await getPlayerByUserId(user.id);
    if (!player) return { error: "Profil negăsit." };

    const name = String(formData.get("name") ?? "").trim();
    if (!name) return { error: "Numele nu poate fi gol." };
    const phone = String(formData.get("phone") ?? "").trim();
    const discord = String(formData.get("discord") ?? "").trim();
    if (name.length > 60 || phone.length > 30 || discord.length > 40) {
      return { error: "Unul dintre câmpuri e prea lung." };
    }

    await updatePlayerProfile(player.id, { name, phone: phone || null, discord: discord || null });
    revalidatePath("/cont");
    revalidatePath("/cont/setari");
    return { ok: true };
  } catch (error) {
    console.error("updateProfile failed", error);
    return { error: "Profilul nu a putut fi salvat. Încearcă din nou." };
  }
}

// Re-sync elo/level din Data API pentru contul FACEIT deja legat (prin OAuth).
export async function refreshFaceit(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player?.faceitId) return;
  const p = await getPlayer(player.faceitId);
  if (!p) return;
  const cs2 = p.games?.["cs2"];
  await updatePlayerFaceit(player.id, {
    faceitId: player.faceitId,
    faceitNickname: p.nickname || player.faceitNickname || "",
    faceitElo: cs2?.faceit_elo ?? null,
    faceitSkillLevel: cs2?.skill_level ?? null,
  });
  revalidatePath("/cont");
}

export async function unlinkFaceit(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updatePlayerFaceit(player.id, null);
  revalidatePath("/cont");
  revalidatePath("/cont/setari");
}

export async function unlinkDiscord(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updatePlayerDiscord(player.id, null);
  revalidatePath("/cont");
  revalidatePath("/cont/setari");
}

export async function markNotificationsSeen(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updateNotificationsSeenAt(player.id);
  revalidatePath("/cont");
}

export async function updateEmailPreferences(
  _prev: EmailPreferencesActionState,
  formData: FormData,
): Promise<EmailPreferencesActionState> {
  try {
    const user = await requireUser();
    const player = await getPlayerByUserId(user.id);
    if (!player) return { error: "Profil negăsit." };

    await saveEmailPreferences(player.id, {
      teamInvites: formData.get("teamInvites") === "on",
      tournamentUpdates: formData.get("tournamentUpdates") === "on",
      checkinReminders: formData.get("checkinReminders") === "on",
    });
    revalidatePath("/cont/setari");
    return { ok: true };
  } catch {
    return { error: "Preferințele nu au putut fi salvate." };
  }
}
