"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { posts } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { slugify, parseRequired, type ActionState } from "../../lib/admin/validation";

function readPost(fd: FormData) {
  const title = parseRequired(fd, "title");
  const slug = parseRequired(fd, "slug") || slugify(title);
  const tag = parseRequired(fd, "tag") || "RECAP";
  const gameSlug = parseRequired(fd, "gameSlug") || null;
  const excerpt = parseRequired(fd, "excerpt");
  const body = String(fd.get("body") ?? "").trim();
  const imageUrl = parseRequired(fd, "imageUrl") || null;
  const readRaw = parseRequired(fd, "readMinutes");
  const readMinutes = readRaw ? Number(readRaw) : null;
  const dateRaw = parseRequired(fd, "publishedAt");
  const publishedAt = dateRaw ? new Date(dateRaw) : new Date();
  return { title, slug, tag, gameSlug, excerpt, body, imageUrl, readMinutes, publishedAt };
}

function validate(p: ReturnType<typeof readPost>): string | null {
  if (!p.title || !p.excerpt || !p.body) return "Titlu, rezumat și conținut sunt obligatorii.";
  if (p.readMinutes !== null && Number.isNaN(p.readMinutes)) return "Minutele de citit trebuie să fie număr.";
  if (Number.isNaN(p.publishedAt.getTime())) return "Data publicării e invalidă.";
  return null;
}

export async function createPost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPost(fd);
  const err = validate(p);
  if (err) return { error: err };
  try {
    await db.insert(posts).values(p);
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidateBlog();
  redirect("/admin/blog");
}

export async function updatePost(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPost(fd);
  const err = validate(p);
  if (err) return { error: err };
  try {
    await db.update(posts).set(p).where(eq(posts.id, id));
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidateBlog();
  redirect("/admin/blog");
}

export async function deletePost(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(posts).where(eq(posts.id, id));
  revalidateBlog();
  redirect("/admin/blog");
}

function revalidateBlog() {
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
  revalidatePath("/");
}

function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/unique|duplicate/i.test(msg)) return "Slug-ul există deja.";
  return "Nu s-a putut salva.";
}
