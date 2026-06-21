"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { players } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

function readPlayer(fd: FormData) {
  return {
    name: parseRequired(fd, "name"),
    gamertag: parseRequired(fd, "gamertag") || null,
    avatarUrl: parseRequired(fd, "avatarUrl") || null,
    country: parseRequired(fd, "country") || null,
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
