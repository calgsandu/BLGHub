import { BlgIndex } from "../components/BlgIndex";
import { Leaderboard } from "../components/Leaderboard";
import { PlayerRanking } from "../components/PlayerRanking";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clasament · BLG Hub",
  description: "Clasamentul jucătorilor și echipelor din scena esports a Moldovei.",
};

export default function ClasamentPage() {
  return (
    <div className="ls-wrap">
      <BlgIndex />
      <PlayerRanking />
      <Leaderboard />
    </div>
  );
}
