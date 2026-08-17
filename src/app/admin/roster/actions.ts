"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { rosterMembers } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

function readMember(fd: FormData) {
  const handle = parseRequired(fd, "handle");
  const name = parseRequired(fd, "name") || handle;
  const role = parseRequired(fd, "role");
  const game = parseRequired(fd, "game") || "CS2";
  const initials = (parseRequired(fd, "initials") || handle.slice(0, 2)).toUpperCase();
  const accent = parseRequired(fd, "accent") || "#6B5797";
  const status = parseRequired(fd, "status") || null;
  const photoUrl = parseRequired(fd, "photoUrl") || null;
  const bio = parseRequired(fd, "bio") || null;
  const faceitNickname = parseRequired(fd, "faceitNickname") || null;
  const sortRaw = parseRequired(fd, "sortOrder");
  const sortOrder = sortRaw ? Number(sortRaw) : 0;
  return { handle, name, role, game, initials, accent, status, photoUrl, bio, faceitNickname, sortOrder };
}

export async function createRosterMember(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const m = readMember(fd);
  if (!m.handle || !m.role) return { error: "Handle și rol sunt obligatorii." };
  if (Number.isNaN(m.sortOrder)) return { error: "Ordinea trebuie să fie număr." };
  try {
    await db.insert(rosterMembers).values(m);
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/admin/roster");
  revalidatePath("/echipa");
  revalidatePath("/");
  redirect("/admin/roster");
}

export async function updateRosterMember(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const m = readMember(fd);
  if (!m.handle || !m.role) return { error: "Handle și rol sunt obligatorii." };
  if (Number.isNaN(m.sortOrder)) return { error: "Ordinea trebuie să fie număr." };
  try {
    await db.update(rosterMembers).set(m).where(eq(rosterMembers.id, id));
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/admin/roster");
  revalidatePath("/echipa");
  revalidatePath("/");
  redirect("/admin/roster");
}

export async function deleteRosterMember(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(rosterMembers).where(eq(rosterMembers.id, id));
  revalidatePath("/admin/roster");
  revalidatePath("/echipa");
  revalidatePath("/");
  redirect("/admin/roster");
}

function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/unique|duplicate/i.test(msg)) return "Handle-ul există deja în roster.";
  return "Nu s-a putut salva.";
}
