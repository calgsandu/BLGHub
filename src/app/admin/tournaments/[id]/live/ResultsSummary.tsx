import { Trophy } from "lucide-react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import { deriveStandings } from "../../../../lib/tournament/workspace";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "../../../../lib/tournament/engine/standings";

function toStandingsMatch(matches: MatchView[]): StandingsMatch[] {
  return matches.map((m) => ({
    status: m.status, bracket: m.bracket,
    participants: m.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score, placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
}

export function ResultsSummary({ matches, formatKind }: { matches: MatchView[]; formatKind?: string }) {
  // Table formats (group matches) → standings table.
  if (matches.some((m) => m.bracket === "group")) {
    const isBr = formatKind === "br_points";
    const rows = isBr ? brPointsStandings(toStandingsMatch(matches)) : roundRobinStandings(toStandingsMatch(matches));
    const champ = rows.find((r) => r.rank === 1 && matches.every((m) => m.status === "done"));
    return (
      <div>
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
    return <p className="adm-note">Niciun rezultat încă.</p>;
  }
  return (
    <div>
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
