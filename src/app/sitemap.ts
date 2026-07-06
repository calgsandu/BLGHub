import type { MetadataRoute } from "next";
import { db, safe } from "./lib/db";
import { tournaments } from "./lib/db/schema";
import { POSTS } from "./lib/data";
import { SITE_URL } from "./lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/turnee`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/clasament`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/bracket`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/live`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/echipa`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/termeni`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/confidentialitate`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/cookies`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const rows = await safe(
    db.select({ slug: tournaments.slug, createdAt: tournaments.createdAt }).from(tournaments),
    [],
  );
  const tournamentRoutes: MetadataRoute.Sitemap = rows.map((t) => ({
    url: `${SITE_URL}/turnee/${t.slug}`,
    lastModified: t.createdAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const blogRoutes: MetadataRoute.Sitemap = POSTS.map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...tournamentRoutes, ...blogRoutes];
}
