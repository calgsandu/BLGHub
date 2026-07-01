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
    <>
      <section className="page-hero">
        <h1>Clasament <span className="accent">Moldova</span></h1>
        <p>Live, după ELO FACEIT și puncte din turnee.</p>
      </section>

      <div className="ls-wrap">
        <BlgIndex />
        <PlayerRanking />
        <Leaderboard />
      </div>
    </>
  );
}
