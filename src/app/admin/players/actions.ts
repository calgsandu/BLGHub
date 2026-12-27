"use server";
import { revalidateSite } from "../../lib/revalidate";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { players } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { isUniqueViolation, parseRequired, type ActionState } from "../../lib/admin/validation";
import { freePlayerSlug } from "../../lib/auth/player";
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

/** Un cont ține de un singur jucător; altă eroare nu e a formularului. */
function taken(e: unknown): ActionState {
  if (isUniqueViolation(e)) return { error: "Contul e legat deja de alt jucător." };
  throw e;
}

export async function createPlayer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  try { await db.insert(players).values({ ...p, slug: await freePlayerSlug(p.gamertag || p.name) }); }
  catch (e) { return taken(e); }
  revalidateSite();
  redirect("/admin/players");
}

export async function updatePlayer(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  const [current] = await db.select({ slug: players.slug }).from(players).where(eq(players.id, id));
  if (!current) return { error: "Jucătorul nu mai există." };
  // Adresa publică rămâne aceeași la schimbarea numelui; cine n-are încă, o primește acum.
  const slug = current.slug ?? await freePlayerSlug(p.gamertag || p.name);
  try { await db.update(players).set({ ...p, slug }).where(eq(players.id, id)); }
  catch (e) { return taken(e); }
  revalidateSite();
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
  revalidateSite();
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
  revalidateSite();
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
  revalidateSite();
  redirect("/admin/players");
}
