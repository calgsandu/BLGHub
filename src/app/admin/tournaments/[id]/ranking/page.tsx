import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { FaceitRanking } from "../../../../components/FaceitRanking";

export const dynamic = "force-dynamic";

export default async function RankingTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTournamentById(Number(id));
  if (!t) notFound();
  const gameKey = t.faceitGameKey || "cs2";
  return (
    <div>
      <h2>Ranking FACEIT</h2>
      <p className="adm-note">
        Clasamentul jucătorilor din championship-ul FACEIT legat de acest turneu, sortat după ELO.
      </p>
      <FaceitRanking championshipId={t.faceitChampionshipId ?? null} gameKey={gameKey} />
    </div>
  );
}
