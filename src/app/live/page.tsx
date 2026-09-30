import { getGamesMap } from "../lib/db/queries/games";
import { getLiveMatches, getCommentaryForMatch } from "../lib/db/queries/live";
import { liveStageLabel } from "../lib/tournament/live";
import { Poller } from "../components/Poller";
import LiveClient, { type LiveMatch } from "./LiveClient";
import "./live.css";
import { pageMeta } from "../lib/seo";

export const revalidate = 15;
const LIVE_META = pageMeta({
  title: "Live Acum",
  path: "/live",
  description: "Meciurile turneelor BLG Hub transmise live: stream, scoruri și comentarii în timp real.",
});

// Fără meciuri, pagina e doar jocul Pong: o ținem afară din index până intră un meci.
export async function generateMetadata() {
  const live = await getLiveMatches();
  return live.length ? LIVE_META : { ...LIVE_META, robots: { index: false, follow: true } };
}

type Cmt = { id: number; body: string; kind: string };

export default async function LivePage() {
  const [GAMES, live] = await Promise.all([getGamesMap(), getLiveMatches()]);
  const matches: LiveMatch[] = live.map((m) => ({
    matchId: m.matchId,
    game: m.game,
    a: m.a, b: m.b, sa: m.sa, sb: m.sb,
    stage: liveStageLabel(m.roundLabel, m.bracket),
    streamUrl: m.streamUrl,
  }));

  const commentsByMatch: Record<number, Cmt[]> = {};
  await Promise.all(matches.map(async (m) => {
    const rows = await getCommentaryForMatch(m.matchId);
    commentsByMatch[m.matchId] = rows.map((c) => ({ id: c.id, body: c.body, kind: c.kind }));
  }));

  return (
    <>
      <Poller />
      <LiveClient GAMES={GAMES} matches={matches} commentsByMatch={commentsByMatch} />
    </>
  );
}
