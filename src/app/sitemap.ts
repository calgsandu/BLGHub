import type { MetadataRoute } from "next";
import { db, safe } from "./lib/db";
import { tournaments, games, players, teams, teamMembers } from "./lib/db/schema";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { getPosts } from "./lib/db/queries/posts";
import { SITE_URL } from "./lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await safe(
    db.select({ slug: tournaments.slug, createdAt: tournaments.createdAt, gameId: tournaments.gameId }).from(tournaments),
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
    lastModified: p.publishedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // Paginile-hub n-au dată proprie: se schimbă când apare un turneu sau un articol nou.
  const latest = (dates: Date[]) => dates.reduce<Date | undefined>((a, d) => (!a || d > a ? d : a), undefined);
  const lastTournament = latest(rows.map((t) => t.createdAt));
  const lastPost = latest(posts.map((p) => new Date(p.publishedAt)));
  const lastAny = latest([lastTournament, lastPost].filter((d): d is Date => !!d));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: lastAny, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/turnee`, lastModified: lastTournament, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/clasament`, lastModified: lastTournament, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/jucatori`, lastModified: lastTournament, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified: lastPost, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/despre`, lastModified: lastTournament, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/echipa`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/termeni`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/confidentialitate`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/cookies`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const gameRows = await safe(db.select({ id: games.id, slug: games.slug }).from(games), []);
  // Doar jocurile cu cel puțin un turneu; restul sunt pagini goale (noindex).
  const gameRoutes: MetadataRoute.Sitemap = gameRows.filter((g) => rows.some((t) => t.gameId === g.id)).map((g) => ({
    url: `${SITE_URL}/jocuri/${g.slug}`,
    lastModified: latest(rows.filter((t) => t.gameId === g.id).map((t) => t.createdAt)),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  // Profilurile și echipele sunt paginile cu nume proprii — exact ce caută lumea.
  const playerRows = await safe(
    db.select({ slug: players.slug, createdAt: players.createdAt }).from(players).where(and(
      isNotNull(players.slug),
      // Doar profilurile cu cel puțin un turneu (solo sau prin echipă) — restul sunt noindex.
      sql`(exists (select 1 from tournament_entries te where te.player_id = ${players.id})
        or exists (select 1 from team_members tm join tournament_entries te on te.team_id = tm.team_id
                   where tm.player_id = ${players.id} and tm.status = 'active'))`,
    )),
    [],
  );
  const playerRoutes: MetadataRoute.Sitemap = playerRows.map((p) => ({
    url: `${SITE_URL}/jucatori/${p.slug}`,
    lastModified: p.createdAt,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  // Doar echipele cu cel puțin un jucător activ; o echipă goală e o pagină subțire.
  const teamRows = await safe(
    db.selectDistinct({ id: teams.id, createdAt: teams.createdAt })
      .from(teams)
      .innerJoin(teamMembers, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.status, "active")),
    [],
  );
  const teamRoutes: MetadataRoute.Sitemap = teamRows.map((t) => ({
    url: `${SITE_URL}/echipe/${t.id}`,
    lastModified: t.createdAt,
    changeFrequency: "weekly",
    priority: 0.4,
  }));

  return [...staticRoutes, ...tournamentRoutes, ...blogRoutes, ...gameRoutes, ...playerRoutes, ...teamRoutes];
}
