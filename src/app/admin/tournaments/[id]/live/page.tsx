import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { getCommentaryForTournament } from "../../../../lib/db/queries/live";
import { MatchLiveCard } from "./MatchLiveCard";

export const dynamic = "force-dynamic";

export default async function LiveTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [allMatches, commentsByMatch] = await Promise.all([
    getMatchesForTournament(tournamentId),
    getCommentaryForTournament(tournamentId),
  ]);
  const playable = allMatches.filter((m) => m.participants.some((p) => p.entryId));

  return (
    <div>
      <h2>Live</h2>
      {playable.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun meci de gestionat. Generează bracket-ul în tab-ul Bracket.</p></div></div>
      ) : (
        <div className="adm-live-grid">
          {playable.map((m) => (
            <MatchLiveCard key={m.id} m={m} tournamentId={tournamentId} comments={commentsByMatch[m.id] ?? []} />
          ))}
        </div>
      )}
    </div>
  );
}
