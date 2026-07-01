import { Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getFormatById } from "../../../../lib/db/queries/formats";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { deriveStandings } from "../../../../lib/tournament/workspace";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "../../../../lib/tournament/engine/standings";

export const dynamic = "force-dynamic";

function toStandingsMatch(matches: Awaited<ReturnType<typeof getMatchesForTournament>>): StandingsMatch[] {
  return matches.map((m) => ({
    status: m.status, bracket: m.bracket,
    participants: m.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score, placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
}

export default async function ResultsTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [matches, fmt] = await Promise.all([
    getMatchesForTournament(tournamentId),
    t.formatId ? getFormatById(t.formatId) : Promise.resolve(undefined),
  ]);

  // Table formats (group matches) → standings table.
  if (matches.some((m) => m.bracket === "group")) {
    const isBr = fmt?.kind === "br_points";
    const rows = isBr ? brPointsStandings(toStandingsMatch(matches)) : roundRobinStandings(toStandingsMatch(matches));
    const champ = rows.find((r) => r.rank === 1 && (matches.every((m) => m.status === "done")));
    return (
      <div>
        <h2>Rezultate</h2>
        {champ && <div className="adm-champion"><Trophy size={16} className="ico-inline" aria-hidden /> Campion: <strong>{champ.name}</strong></div>}
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>#</th><th>Participant</th><th className="num">J</th>
                {isBr ? <th className="num">Top1</th> : <><th className="num">V</th><th className="num">E</th><th className="num">Î</th></>}
                <th className="num">Pct</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.entryId ?? r.name}>
                  <td className="num">{r.rank}</td><td>{r.name}</td>
                  <td className="num">{r.played}</td>
                  {isBr ? <td className="num">{r.wins}</td> : <><td className="num">{r.wins}</td><td className="num">{r.draws}</td><td className="num">{r.losses}</td></>}
                  <td className="num"><strong>{r.points}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Tree formats → per-round results.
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
      {champion && <div className="adm-champion"><Trophy size={16} className="ico-inline" aria-hidden /> Campion: <strong>{champion}</strong></div>}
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
