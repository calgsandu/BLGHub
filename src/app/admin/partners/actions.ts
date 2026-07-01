"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { partners } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

const TIERS = ["principal", "media", "partener"] as const;
type Tier = (typeof TIERS)[number];

function readPartner(fd: FormData) {
  const tierRaw = parseRequired(fd, "tier");
  const tier: Tier = (TIERS as readonly string[]).includes(tierRaw) ? (tierRaw as Tier) : "partener";
  const sortRaw = Number(parseRequired(fd, "sortOrder"));
  return {
    name: parseRequired(fd, "name"),
    logoUrl: parseRequired(fd, "logoUrl") || null,
    url: parseRequired(fd, "url") || null,
    tier,
    sortOrder: Number.isFinite(sortRaw) ? sortRaw : 0,
  };
}

function revalidate() {
  revalidatePath("/admin/partners");
  revalidatePath("/");
}

export async function createPartner(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPartner(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.insert(partners).values(p);
  revalidate();
  redirect("/admin/partners");
}

export async function updatePartner(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPartner(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.update(partners).set(p).where(eq(partners.id, id));
  revalidate();
  redirect("/admin/partners");
}

export async function deletePartner(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(partners).where(eq(partners.id, id));
  revalidate();
  redirect("/admin/partners");
}
