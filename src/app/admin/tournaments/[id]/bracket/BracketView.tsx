import type { MatchView } from "../../../../lib/db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch, type StandingRow } from "../../../../lib/tournament/engine/standings";
import { MatchScoreForm } from "./MatchScoreForm";
import { LobbyResultForm } from "./LobbyResultForm";
import { BracketSlotForm, type BracketEntryOption } from "./BracketSlotForm";

function MatchCard({
  m, tournamentId, entries, editableSlots,
}: {
  m: MatchView;
  tournamentId: number;
  entries: BracketEntryOption[];
  editableSlots: boolean;
}) {
  const p1 = m.participants.find((p) => p.slot === 1);
  const p2 = m.participants.find((p) => p.slot === 2);
  const ready = !!p1?.entryId && !!p2?.entryId && m.status !== "done";
  const cls = `adm-match${m.status === "live" ? " is-live" : ""}${m.bracket === "final" ? " is-final" : ""}`;
  const row = (p: MatchView["participants"][number] | undefined) => (
    <div className={`adm-match-row${p?.isWinner ? " is-win" : ""}`}>
      <span className={`nm${p?.entryId ? "" : " tbd"}`}>{p?.name ?? (p?.entryId === null ? "—" : "TBD")}</span>
      <span className="sc">{p?.score ?? "–"}</span>
    </div>
  );
  return (
    <div className={cls}>
      {row(p1)}{row(p2)}
      {editableSlots && m.status === "pending" && (
        <div className="adm-slot-editor">
          <BracketSlotForm tournamentId={tournamentId} matchId={m.id} slot={1} entryId={p1?.entryId ?? null} entries={entries} />
          <BracketSlotForm tournamentId={tournamentId} matchId={m.id} slot={2} entryId={p2?.entryId ?? null} entries={entries} />
        </div>
      )}
      {ready && <MatchScoreForm matchId={m.id} tournamentId={tournamentId} />}
      {m.status === "done" && <div className="adm-match-done">Final</div>}
    </div>
  );
}

function Columns({
  matches, tournamentId, entries,
}: {
  matches: MatchView[];
  tournamentId: number;
  entries: BracketEntryOption[];
}) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div className="adm-bracket">
      {rounds.map((r) => {
        const col = matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
        return (
          <div key={r} className="adm-bracket-col">
            <h4>{col[0]?.roundLabel ?? `Runda ${r}`}</h4>
            {col.map((m) => (
              <MatchCard
                key={m.id}
                m={m}
                tournamentId={tournamentId}
                entries={entries}
                editableSlots={r === 1 && (m.bracket === "winners" || m.bracket === "final")}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function StandingsTable({ rows, br }: { rows: StandingRow[]; br?: boolean }) {
  return (
    <div className="adm-table-wrap" style={{ marginTop: 20 }}>
      <table className="adm-table">
        <thead>
          <tr>
            <th>#</th><th>Participant</th><th className="num">J</th>
            {br ? <th className="num">Top1</th> : <><th className="num">V</th><th className="num">E</th><th className="num">Î</th></>}
            <th className="num">Pct</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.entryId ?? r.name}>
              <td className="num">{r.rank}</td><td>{r.name}</td>
              <td className="num">{r.played}</td>
              {br ? <td className="num">{r.wins}</td> : <><td className="num">{r.wins}</td><td className="num">{r.draws}</td><td className="num">{r.losses}</td></>}
              <td className="num"><strong>{r.points}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function toStandingsMatch(matches: MatchView[]): StandingsMatch[] {
  return matches.map((m) => ({
    status: m.status, bracket: m.bracket,
    participants: m.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score, placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
}

export function BracketView({
  matches, shape, tournamentId, kind, entries,
}: {
  matches: MatchView[];
  shape: "tree" | "table";
  tournamentId: number;
  kind: string;
  entries: BracketEntryOption[];
}) {
  if (shape === "tree") {
    const sides: { key: "winners" | "losers" | "final"; label: string }[] = [
      { key: "winners", label: "Winners Bracket" },
      { key: "losers", label: "Losers Bracket" },
      { key: "final", label: "Grand Final" },
    ];
    const present = sides.filter((s) => matches.some((m) => m.bracket === s.key));
    const single = present.length <= 1;
    return (
      <div>
        <div className="adm-slot-panel">
          <div>
            <span className="adm-kicker">Așezare participanți</span>
            <h3>Sloturi bracket</h3>
            <p>Alege manual participanții în runda 1 sau folosește random. După ce ai scoruri/live, sloturile se blochează.</p>
          </div>
          <div className="adm-slot-pool">
            {entries.map((entry) => <span key={entry.id}>{entry.displayName}</span>)}
          </div>
        </div>
        {present.map((s) => {
          const side = matches.filter((m) => m.bracket === s.key);
          return (
            <section key={s.key} style={{ marginBottom: 28 }}>
              {!single && <h3 className="adm-bracket-side">{s.label}</h3>}
              <Columns matches={side} tournamentId={tournamentId} entries={entries} />
            </section>
          );
        })}
      </div>
    );
  }

  // table shape
  const isBr = kind === "br_points";
  const standings = isBr ? brPointsStandings(toStandingsMatch(matches)) : roundRobinStandings(toStandingsMatch(matches));
  const byRound = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div>
      {isBr
        ? byRound.map((r) => {
            const lobby = matches.find((m) => m.round === r)!;
            return (
              <section key={r} style={{ marginBottom: 18 }}>
                <h4>{lobby.roundLabel ?? `Lobby ${r}`}</h4>
                <LobbyResultForm m={lobby} tournamentId={tournamentId} />
              </section>
            );
          })
        : byRound.map((r) => {
            const col = matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
            return (
              <section key={r} style={{ marginBottom: 14 }}>
                <h4>{col[0]?.roundLabel ?? `Runda ${r}`}</h4>
                <div className="adm-rr-list">
                  {col.map((m) => (
                    <MatchCard
                      key={m.id}
                      m={m}
                      tournamentId={tournamentId}
                      entries={entries}
                      editableSlots={false}
                    />
                  ))}
                </div>
              </section>
            );
          })}
      <StandingsTable rows={standings} br={isBr} />
    </div>
  );
}
