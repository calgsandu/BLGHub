import { desc, eq } from "drizzle-orm";
import { db, safe } from "../index";
import { posts, type Post } from "../schema";
import { roFormat } from "../../../lib/datetime";

/** Forma pe care o consumă randarea. */
export type PostView = {
  id: number | string;
  slug: string;
  gameSlug: string | null;
  tag: string;
  title: string;
  excerpt: string;
  body: string[];
  date: string;
  /** ISO, pentru datele structurate. */
  publishedAt: string;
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
    date: roFormat(p.publishedAt, { day: "2-digit", month: "short", year: "numeric" }),
    publishedAt: p.publishedAt.toISOString(),
    read: p.readMinutes ? `${p.readMinutes} min` : null,
    imageUrl: p.imageUrl,
  };
}

// Recap-urile de pornire au fost mutate în DB (scripts/import-posts.ts), deci
// tabela e singura sursă. Fallback-ul hardcodat de dinainte reînvia cele patru
// articole ori de câte ori tabela rămânea goală — inclusiv după ce erau șterse
// intenționat din admin.
export async function getPosts(): Promise<PostView[]> {
  const rows = await safe(db.select().from(posts).orderBy(desc(posts.publishedAt)), [] as Post[]);
  return rows.map(fromDb);
}

export async function getPostViewBySlug(slug: string): Promise<PostView | undefined> {
  const rows = await safe(db.select().from(posts).where(eq(posts.slug, slug)).limit(1), [] as Post[]);
  return rows[0] ? fromDb(rows[0]) : undefined;
}

export async function getAllPostRows(): Promise<Post[]> {
  return safe(db.select().from(posts).orderBy(desc(posts.publishedAt)), []);
}

export async function getPostById(id: number): Promise<Post | undefined> {
  if (!Number.isInteger(id)) return undefined;
  const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return rows[0];
}
