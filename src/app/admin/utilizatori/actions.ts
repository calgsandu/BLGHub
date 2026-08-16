"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../../lib/auth/session";
import { setUserRole } from "../../lib/db/queries/users";

export async function setAdmin(userId: string, makeAdmin: boolean): Promise<void> {
  const me = await requireAdmin();
  // ponytail: no self-demote — the only way to leave the panel with zero admins.
  if (me.id === userId) return;
  await setUserRole(userId, makeAdmin ? "admin" : "user");
  revalidatePath("/admin/utilizatori");
}
