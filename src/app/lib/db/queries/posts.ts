import { desc, eq } from "drizzle-orm";
import { db, safe } from "../index";
import { posts, type Post } from "../schema";
import { POSTS } from "../../data";

/** Formă unică pt. randare, indiferent că postarea vine din DB sau din fallback-ul hardcodat. */
export type PostView = {
  id: number | string;
  slug: string;
  gameSlug: string | null;
  tag: string;
  title: string;
  excerpt: string;
  body: string[];
  date: string;
  read: string | null;
  imageUrl: string | null;
};

function fromDb(p: Post): PostView {
  return {
    id: p.id,
    slug: p.slug,
    gameSlug: p.gameSlug,
    tag: p.tag,
    title: p.title,
    excerpt: p.excerpt,
    body: p.body.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
    date: p.publishedAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", year: "numeric" }),
    read: p.readMinutes ? `${p.readMinutes} min` : null,
    imageUrl: p.imageUrl,
  };
}

function fromHardcoded(p: (typeof POSTS)[number]): PostView {
  return {
    id: p.id,
    slug: p.slug,
    gameSlug: p.gameId,
    tag: p.tag,
    title: p.title,
    excerpt: p.excerpt,
    body: [...p.body],
    date: p.date,
    read: p.read,
    imageUrl: p.image ?? null,
  };
}

// ponytail: cât timp tabela `posts` e goală, blogul arată recap-urile hardcodate
// din lib/data.ts; după prima postare din admin, DB devine singura sursă.
export async function getPosts(): Promise<PostView[]> {
  const rows = await safe(db.select().from(posts).orderBy(desc(posts.publishedAt)), [] as Post[]);
  if (rows.length === 0) return POSTS.map(fromHardcoded);
  return rows.map(fromDb);
}

export async function getPostViewBySlug(slug: string): Promise<PostView | undefined> {
  const rows = await safe(db.select().from(posts).where(eq(posts.slug, slug)).limit(1), [] as Post[]);
  if (rows[0]) return fromDb(rows[0]);
  const hard = POSTS.find((p) => p.slug === slug);
  return hard ? fromHardcoded(hard) : undefined;
}

export async function getAllPostRows(): Promise<Post[]> {
  return safe(db.select().from(posts).orderBy(desc(posts.publishedAt)), []);
}

export async function getPostById(id: number): Promise<Post | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return rows[0];
}
