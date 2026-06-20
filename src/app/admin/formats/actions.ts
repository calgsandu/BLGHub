"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { tournamentFormats } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

const KINDS = ["single_elim","double_elim","round_robin","groups_ko","swiss","br_points"] as const;
type Kind = typeof KINDS[number];

function readFormat(fd: FormData): { error?: string; value?: { name: string; kind: Kind; params: Record<string, number> } } {
  const name = parseRequired(fd, "name");
  const kind = parseRequired(fd, "kind") as Kind;
  if (!name) return { error: "Numele este obligatoriu." };
  if (!KINDS.includes(kind)) return { error: "Tip format invalid." };
  const params: Record<string, number> = {};
  const bestOf = parseRequired(fd, "bestOf");
  const groupSize = parseRequired(fd, "groupSize");
  if (bestOf) params.bestOf = Number(bestOf);
  if (groupSize) params.groupSize = Number(groupSize);
  if (Object.values(params).some(Number.isNaN)) return { error: "Parametrii trebuie să fie numere." };
  return { value: { name, kind, params } };
}

export async function createFormat(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readFormat(fd);
  if (error) return { error };
  await db.insert(tournamentFormats).values(value!);
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}

export async function updateFormat(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readFormat(fd);
  if (error) return { error };
  await db.update(tournamentFormats).set(value!).where(eq(tournamentFormats.id, id));
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}

export async function deleteFormat(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(tournamentFormats).where(eq(tournamentFormats.id, id));
  } catch {
    redirect("/admin/formats?error=in-use");
  }
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}
