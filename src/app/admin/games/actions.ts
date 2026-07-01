"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { games } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { slugify, parseRequired, type ActionState } from "../../lib/admin/validation";

function readGame(fd: FormData) {
  const name = parseRequired(fd, "name");
  const short = parseRequired(fd, "short");
  const slug = parseRequired(fd, "slug") || slugify(name);
  const tag = parseRequired(fd, "tag");
  const tint = parseRequired(fd, "tint") || "#cccccc";
  const posY = parseRequired(fd, "posY") || "20%";
  const steamRaw = parseRequired(fd, "steamAppId");
  const steamAppId = steamRaw ? Number(steamRaw) : null;
  const imageUrl = parseRequired(fd, "imageUrl") || null;
  const live = fd.get("live") === "on";
  return { name, short, slug, tag, tint, posY, steamAppId, imageUrl, live };
}

export async function createGame(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const g = readGame(fd);
  if (!g.name || !g.short || !g.slug) return { error: "Nume, abreviere și slug sunt obligatorii." };
  if (g.steamAppId !== null && Number.isNaN(g.steamAppId)) return { error: "Steam App ID trebuie să fie număr." };
  try {
    await db.insert(games).values(g);
  } catch (e) {
    return { error: friendly(e, "Slug-ul există deja sau datele sunt invalide.") };
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

export async function updateGame(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const g = readGame(fd);
  if (!g.name || !g.short || !g.slug) return { error: "Nume, abreviere și slug sunt obligatorii." };
  if (g.steamAppId !== null && Number.isNaN(g.steamAppId)) return { error: "Steam App ID trebuie să fie număr." };
  try {
    await db.update(games).set(g).where(eq(games.id, id));
  } catch (e) {
    return { error: friendly(e, "Nu s-a putut salva (slug duplicat?).") };
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

export async function deleteGame(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(games).where(eq(games.id, id));
  } catch {
    // FK violation: game referenced by tournaments
    redirect("/admin/games?error=in-use");
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

function friendly(e: unknown, fallback: string): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/unique|duplicate/i.test(msg)) return "Slug-ul există deja.";
  return fallback;
}
