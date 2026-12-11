import { getPosts } from "../lib/db/queries/posts";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { getGamesMap } from "../lib/db/queries/games";
import { formatPrize } from "../lib/tournament/prize";
import { SITE_URL } from "../lib/site";
import { buildRssXml, type RssItem } from "../lib/llms";

export const revalidate = 1800;

export async function GET() {
  const [posts, active, past, games] = await Promise.all([
    getPosts(),
    getActiveTournaments(),
    getPastTournaments(),
    getGamesMap(),
  ]);

  const postItems: RssItem[] = posts.map((p) => ({
    title: p.title,
    url: `${SITE_URL}/blog/${p.slug}`,
    description: p.excerpt,
    pubDate: new Date(p.publishedAt),
    category: p.tag,
  }));

  const tnItems: RssItem[] = [...active, ...past]
    .filter((t): t is typeof t & { startsAt: Date } => t.startsAt !== null)
    .map((t) => {
      const g = games[t.gameSlug];
      const prize = formatPrize(t.prize, "");
      const winner = "winner" in t && t.winner ? ` Campion: ${t.winner}.` : "";
      return {
        title: `${t.name} (${g?.short ?? t.gameSlug})`,
        url: `${SITE_URL}/turnee/${t.slug}`,
        description: [
          `Turneu ${g?.name ?? t.gameSlug} ${t.mode === "solo" ? "individual" : "pe echipe"} în Moldova.`,
          prize ? `Fond de premii: ${prize}.` : "",
          winner.trim(),
          t.description ?? "",
        ]
          .filter(Boolean)
          .join(" "),
        pubDate: t.startsAt,
        category: g?.name ?? "Turneu",
      };
    });

  return new Response(buildRssXml([...postItems, ...tnItems]), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
    },
  });
}
