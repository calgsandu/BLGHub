"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth/session";
import { normalizeAvatarConfig } from "../lib/avatar";
import {
  getPlayerByUserId, updatePlayerAvatarConfig, updatePlayerProfile, updateNotificationsSeenAt,
} from "../lib/db/queries/account";

export type AvatarActionState = { error?: string; ok?: boolean };
export type ProfileActionState = { error?: string; ok?: boolean };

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

    await updatePlayerProfile(player.id, { name, phone: phone || null, discord: discord || null });
    revalidatePath("/cont");
    return { ok: true };
  } catch (error) {
    console.error("updateProfile failed", error);
    return { error: "Profilul nu a putut fi salvat. Încearcă din nou." };
  }
}

export async function markNotificationsSeen(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updateNotificationsSeenAt(player.id);
  revalidatePath("/cont");
}
