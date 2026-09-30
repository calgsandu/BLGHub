import type { MetadataRoute } from "next";
import { db, safe } from "./lib/db";
import { tournaments, games, players, teams, teamMembers } from "./lib/db/schema";
import { eq, isNotNull } from "drizzle-orm";
import { getPosts } from "./lib/db/queries/posts";
import { SITE_URL } from "./lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/turnee`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/clasament`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/jucatori`, changeFrequency: "daily", priority: 0.8 },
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

  const posts = await getPosts();
  const blogRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const gameRows = await safe(db.select({ slug: games.slug }).from(games), []);
  const gameRoutes: MetadataRoute.Sitemap = gameRows.map((g) => ({
    url: `${SITE_URL}/jocuri/${g.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  // Profilurile și echipele sunt paginile cu nume proprii — exact ce caută lumea.
  const playerRows = await safe(
    db.select({ slug: players.slug }).from(players).where(isNotNull(players.slug)),
    [],
  );
  const playerRoutes: MetadataRoute.Sitemap = playerRows.map((p) => ({
    url: `${SITE_URL}/jucatori/${p.slug}`,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  // Doar echipele cu cel puțin un jucător activ; o echipă goală e o pagină subțire.
  const teamRows = await safe(
    db.selectDistinct({ id: teams.id })
      .from(teams)
      .innerJoin(teamMembers, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.status, "active")),
    [],
  );
  const teamRoutes: MetadataRoute.Sitemap = teamRows.map((t) => ({
    url: `${SITE_URL}/echipe/${t.id}`,
    changeFrequency: "weekly",
    priority: 0.4,
  }));

  return [...staticRoutes, ...tournamentRoutes, ...blogRoutes, ...gameRoutes, ...playerRoutes, ...teamRoutes];
}
