"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth/session";
import { auth } from "../lib/auth/server";
import { normalizeAvatarConfig } from "../lib/avatar";
import { getPlayerByNickname } from "../lib/faceit/client";
import {
  getPlayerByUserId, updatePlayerAvatarConfig, updatePlayerProfile, updateNotificationsSeenAt,
  updatePlayerFaceit, updatePlayerDiscord,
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

export type FaceitPreview = {
  faceitId: string;
  nickname: string;
  avatar: string | null;
  country: string | null;
  elo: number | null;
  level: number | null;
};
export type FaceitLookupState = { found?: FaceitPreview; error?: string };

async function fetchFaceitPreview(nickname: string): Promise<FaceitPreview | null> {
  const p = await getPlayerByNickname(nickname.trim());
  if (!p) return null;
  const cs2 = p.games?.["cs2"];
  return {
    faceitId: p.player_id,
    nickname: p.nickname,
    avatar: p.avatar ?? null,
    country: p.country ?? null,
    elo: cs2?.faceit_elo ?? null,
    level: cs2?.skill_level ?? null,
  };
}

export async function lookupFaceit(
  _prev: FaceitLookupState,
  formData: FormData,
): Promise<FaceitLookupState> {
  await requireUser();
  const nickname = String(formData.get("nickname") ?? "").trim();
  if (!nickname) return { error: "Introdu nickname-ul FACEIT." };
  const found = await fetchFaceitPreview(nickname);
  if (!found) return { error: "Nu am găsit acest nickname pe FACEIT." };
  return { found };
}

export async function linkFaceit(
  _prev: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  try {
    const user = await requireUser();
    const player = await getPlayerByUserId(user.id);
    if (!player) return { error: "Profil negăsit." };
    const nickname = String(formData.get("nickname") ?? "").trim();
    const found = await fetchFaceitPreview(nickname);
    if (!found) return { error: "Nu am găsit acest nickname pe FACEIT." };
    await updatePlayerFaceit(player.id, {
      faceitId: found.faceitId,
      faceitNickname: found.nickname,
      faceitElo: found.elo,
      faceitSkillLevel: found.level,
    });
    revalidatePath("/cont");
    return { ok: true };
  } catch (error) {
    console.error("linkFaceit failed", error);
    return { error: "Contul FACEIT nu a putut fi legat. Încearcă din nou." };
  }
}

export async function refreshFaceit(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player?.faceitNickname) return;
  const found = await fetchFaceitPreview(player.faceitNickname);
  if (!found) return;
  await updatePlayerFaceit(player.id, {
    faceitId: found.faceitId,
    faceitNickname: found.nickname,
    faceitElo: found.elo,
    faceitSkillLevel: found.level,
  });
  revalidatePath("/cont");
}

export async function unlinkFaceit(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updatePlayerFaceit(player.id, null);
  revalidatePath("/cont");
}

type LinkedAccount = { providerId?: string; provider?: string; accountId?: string };

/**
 * După redirectul linkSocial(discord), citește contul legat și sincronizează
 * username-ul Discord pe player. Better Auth: listAccounts → accountInfo.
 */
export async function syncDiscordUsername(): Promise<ProfileActionState> {
  try {
    const user = await requireUser();
    const player = await getPlayerByUserId(user.id);
    if (!player) return { error: "Profil negăsit." };

    const a = auth as unknown as {
      listAccounts?: () => Promise<{ data?: LinkedAccount[] }>;
      accountInfo?: (args: { query: { accountId: string } }) => Promise<{
        data?: { user?: { name?: string; email?: string }; data?: Record<string, unknown> };
      }>;
    };
    if (!a.listAccounts) return { error: "Sincronizarea Discord nu e disponibilă." };

    const accounts = (await a.listAccounts())?.data ?? [];
    const discord = accounts.find((acc) => (acc.providerId ?? acc.provider) === "discord");
    if (!discord?.accountId) return { error: "Niciun cont Discord legat." };

    let username: string | null = null;
    if (a.accountInfo) {
      const info = await a.accountInfo({ query: { accountId: discord.accountId } });
      const raw = info?.data?.data as { username?: string } | undefined;
      username = raw?.username ?? info?.data?.user?.name ?? null;
    }
    await updatePlayerDiscord(player.id, username ?? "discord conectat");
    revalidatePath("/cont");
    return { ok: true };
  } catch (error) {
    console.error("syncDiscordUsername failed", error);
    return { error: "Discord legat, dar username-ul nu a putut fi citit." };
  }
}

export async function unlinkDiscord(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  const a = auth as unknown as {
    unlinkAccount?: (args: { body: { providerId: string } }) => Promise<unknown>;
  };
  try {
    await a.unlinkAccount?.({ body: { providerId: "discord" } });
  } catch (error) {
    console.error("unlinkDiscord (auth) failed", error);
  }
  await updatePlayerDiscord(player.id, null);
  revalidatePath("/cont");
}

export async function markNotificationsSeen(): Promise<void> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return;
  await updateNotificationsSeenAt(player.id);
  revalidatePath("/cont");
}
