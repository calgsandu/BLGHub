import { getGamesMap } from "../lib/db/queries/games";
import { LIVE_MATCHES } from "../lib/data";
import LiveClient from "./LiveClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Live Acum — BLG Hub" };

export default async function LivePage() {
  const GAMES = await getGamesMap();
  return <LiveClient GAMES={GAMES} matches={LIVE_MATCHES} />;
}
