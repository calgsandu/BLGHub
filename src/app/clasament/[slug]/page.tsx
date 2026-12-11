import { notFound, permanentRedirect } from "next/navigation";
import { getGamesMap } from "../../lib/db/queries/games";
import { getPlayerRanking } from "../../lib/db/queries/ranking";
import { gameAliases, pageMeta } from "../../lib/seo";
import { ClasamentView } from "../ClasamentView";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "cs2") return pageMeta({ title: "Clasament FACEIT CS2 Moldova", path: "/clasament", description: "" });

  const [GAMES, rows] = await Promise.all([getGamesMap(), getPlayerRanking(slug)]);
  const g = GAMES[slug];
  if (!g) notFound();

  const aliases = gameAliases(g.slug, g.name, g.short).filter((a) => a !== g.name);
  const aka = aliases[0] ? ` (${aliases[0]})` : "";

  return pageMeta({
    title: `Clasament ${g.name} Moldova`,
    path: `/clasament/${g.slug}`,
    description: `Clasamentul jucătorilor de ${g.name}${aka} din Republica Moldova: puncte câștigate în turneele oficiale BLG Hub, campioni și echipe.`,
    // Fără jucători punctați încă, clasamentul pe joc e gol — rămâne noindex până la primul turneu încheiat.
    noindex: rows.length === 0,
  });
}

export default async function GameClasamentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "cs2") permanentRedirect("/clasament");

  const GAMES = await getGamesMap();
  if (!GAMES[slug]) notFound();

  return <ClasamentView activeSlug={slug} />;
}
