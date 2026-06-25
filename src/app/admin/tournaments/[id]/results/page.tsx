import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { deriveStandings } from "../../../../lib/tournament/workspace";

export const dynamic = "force-dynamic";

export default async function ResultsTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const matches = await getMatchesForTournament(tournamentId);
  const { champion, rounds } = deriveStandings(matches);

  if (rounds.length === 0) {
    return (
      <div>
        <h2>Rezultate</h2>
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun rezultat încă. Generează bracket-ul în tab-ul Bracket.</p></div></div>
      </div>
    );
  }

  return (
    <div>
      <h2>Rezultate</h2>
      {champion && <div className="adm-champion">🏆 Campion: <strong>{champion}</strong></div>}
      {rounds.map((r) => (
        <div key={r.round} style={{ marginBottom: 24 }}>
          <h3>{r.label}</h3>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Meci</th><th className="num">Scor</th><th>Câștigător</th></tr></thead>
              <tbody>
                {r.matches.map((mt, i) => (
                  <tr key={i}>
                    <td>{mt.p1 ?? "—"} vs {mt.p2 ?? "—"}</td>
                    <td className="num">{mt.score1 ?? "–"} : {mt.score2 ?? "–"}</td>
                    <td>{mt.winner ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
