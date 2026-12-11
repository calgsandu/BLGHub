import { getGamesMap, getGameSlugsWithTournaments } from "../lib/db/queries/games";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { getPosts } from "../lib/db/queries/posts";
import { getRosterPlayers } from "../lib/db/queries/roster";
import { getBlgIndexRanking, getPlayerRanking } from "../lib/db/queries/ranking";
import { getMoldovaRanking } from "../lib/faceit/moldova";
import { getSlugsByFaceit } from "../lib/db/queries/players";
import { SITE_URL } from "../lib/site";
import { buildLlmsTxt, type LlmsRankEntry, type LlmsSnapshot } from "../lib/llms";

export const revalidate = 3600;

export async function loadLlmsSnapshot(): Promise<LlmsSnapshot> {
  const [games, playedSlugs, activeTournaments, pastTournaments, posts, roster, blgIndex, blgCs2] =
    await Promise.all([
      getGamesMap(),
      getGameSlugsWithTournaments(),
      getActiveTournaments(),
      getPastTournaments(),
      getPosts(),
      getRosterPlayers(),
      getBlgIndexRanking("cs2", 15),
      getPlayerRanking("cs2"),
    ]);

  let topPlayers: LlmsRankEntry[] = [];
  if (blgIndex.length > 0) {
    topPlayers = blgIndex.map((r) => ({
      rank: r.rank,
      name: r.gamertag ?? r.name,
      metric: `${r.index} BLG Index (${r.faceitElo} ELO FACEIT, ${r.totalPoints} pct BLG)`,
      url: r.slug ? `${SITE_URL}/jucatori/${r.slug}` : undefined,
    }));
  } else if (blgCs2.length > 0) {
    topPlayers = blgCs2.slice(0, 15).map((r) => ({
      rank: r.rank,
      name: r.gamertag ?? r.name,
      metric: `${r.totalPoints} puncte BLG${r.faceitElo ? `, ${r.faceitElo} ELO FACEIT` : ""}`,
      url: r.slug ? `${SITE_URL}/jucatori/${r.slug}` : undefined,
    }));
  } else {
    const faceit = await getMoldovaRanking(15);
    const slugs = await getSlugsByFaceit(faceit.map((r) => ({ id: r.playerId, nickname: r.nickname })));
    topPlayers = faceit.map((r) => ({
      rank: r.rank,
      name: r.nickname,
      metric: `${r.elo} ELO FACEIT (nivel ${r.skillLevel})`,
      url: slugs.has(r.playerId) ? `${SITE_URL}/jucatori/${slugs.get(r.playerId)}` : undefined,
    }));
  }

  return {
    games,
    playedSlugs,
    activeTournaments,
    pastTournaments,
    posts,
    roster,
    topPlayers,
  };
}

export async function GET() {
  const snap = await loadLlmsSnapshot();
  return new Response(buildLlmsTxt(snap), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "all",
    },
  });
}
