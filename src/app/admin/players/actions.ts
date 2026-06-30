"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { players } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";
import { faceitConfigured, getPlayerByNickname } from "../../lib/faceit/client";

function readPlayer(fd: FormData) {
  return {
    name: parseRequired(fd, "name"),
    gamertag: parseRequired(fd, "gamertag") || null,
    avatarUrl: parseRequired(fd, "avatarUrl") || null,
    country: parseRequired(fd, "country") || null,
    faceitNickname: parseRequired(fd, "faceitNickname") || null,
    userId: parseRequired(fd, "userId") || null,
  };
}

export async function createPlayer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.insert(players).values(p);
  revalidatePath("/admin/players");
  redirect("/admin/players");
}

export async function updatePlayer(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.update(players).set(p).where(eq(players.id, id));
  revalidatePath("/admin/players");
  redirect("/admin/players");
}

export async function syncPlayerFaceit(id: number): Promise<void> {
  await requireAdmin();
  if (!faceitConfigured()) redirect("/admin/players?error=no-faceit-key");
  const [pl] = await db.select().from(players).where(eq(players.id, id));
  if (!pl?.faceitNickname) redirect(`/admin/players/${id}?error=no-nickname`);
  const data = await getPlayerByNickname(pl.faceitNickname);
  const cs2 = data?.games?.cs2;
  if (!cs2) redirect(`/admin/players/${id}?error=faceit-not-found`);
  await db.update(players)
    .set({ faceitElo: cs2.faceit_elo ?? null, faceitSkillLevel: cs2.skill_level ?? null })
    .where(eq(players.id, id));
  revalidatePath(`/admin/players/${id}`);
  revalidatePath("/clasament");
  redirect(`/admin/players/${id}?ok=faceit`);
}

export async function syncAllPlayersFaceit(): Promise<void> {
  await requireAdmin();
  if (!faceitConfigured()) redirect("/admin/players?error=no-faceit-key");
  const rows = await db.select().from(players);
  let synced = 0;
  for (const pl of rows) {
    if (!pl.faceitNickname) continue;
    const data = await getPlayerByNickname(pl.faceitNickname);
    const cs2 = data?.games?.cs2;
    if (!cs2) continue;
    await db.update(players)
      .set({ faceitElo: cs2.faceit_elo ?? null, faceitSkillLevel: cs2.skill_level ?? null })
      .where(eq(players.id, pl.id));
    synced++;
  }
  revalidatePath("/admin/players");
  revalidatePath("/clasament");
  revalidatePath("/");
  redirect(`/admin/players?ok=sync-${synced}`);
}

export async function deletePlayer(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(players).where(eq(players.id, id));
  } catch {
    // FK violation: player referenced as tournament winner
    redirect("/admin/players?error=in-use");
  }
  revalidatePath("/admin/players");
  redirect("/admin/players");
}
