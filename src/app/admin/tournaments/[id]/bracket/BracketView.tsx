import type { MatchView } from "../../../../lib/db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch, type StandingRow } from "../../../../lib/tournament/engine/standings";
import { LobbyResultForm } from "./LobbyResultForm";
import { SlotsDndProvider, SlotDropZone, EntryPool } from "./SlotsDnd";

export type BracketEntryOption = { id: number; displayName: string };
export type ScoreMode = "score" | "winner_only";

function MatchCard({
  m, entries, editableSlots, scoreMode,
}: {
  m: MatchView;
  entries: BracketEntryOption[];
  editableSlots: boolean;
  scoreMode: ScoreMode;
}) {
  const cls = `adm-match${m.status === "live" ? " is-live" : ""}${m.bracket === "final" ? " is-final" : ""}`;
  const byId = new Map(entries.map((e) => [e.id, e]));
  const row = (slot: number) => {
    const p = m.participants.find((x) => x.slot === slot);
    const occupied = p?.entryId != null ? byId.get(p.entryId) ?? { id: p.entryId, displayName: p.name ?? "—" } : null;
    return (
      <div className={`adm-match-row${p?.isWinner ? " is-win" : ""}`}>
        {editableSlots ? (
          <SlotDropZone matchId={m.id} slot={slot} occupied={occupied} />
        ) : (
          <span className={`nm${p?.entryId ? "" : " tbd"}`}>{p?.name ?? (m.status === "done" ? "BYE" : "TBD")}</span>
        )}
        {scoreMode === "score" && !editableSlots && <span className="sc">{p?.score ?? "–"}</span>}
      </div>
    );
  };
  return (
    <div className={cls}>
      {row(1)}
      {row(2)}
      {m.status === "live" && <div className="adm-match-done is-live-tag">Live</div>}
      {m.status === "done" && <div className="adm-match-done">Final</div>}
    </div>
  );
}

function Columns({
  matches, entries, editable, scoreMode,
}: {
  matches: MatchView[];
  entries: BracketEntryOption[];
  editable: boolean;
  scoreMode: ScoreMode;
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
                entries={entries}
                editableSlots={editable && m.round === 1 && (m.bracket === "winners" || m.bracket === "final")}
                scoreMode={scoreMode}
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

/** True while the bracket has no results yet — slots can still be rearranged. */
function slotsStillEditable(matches: MatchView[]): boolean {
  return matches.every(
    (m) => m.status === "pending" && m.participants.every((p) => p.score == null && p.placement == null && !p.isWinner),
  );
}

export function BracketView({
  matches, shape, tournamentId, kind, entries, scoreMode,
}: {
  matches: MatchView[];
  shape: "tree" | "table";
  tournamentId: number;
  kind: string;
  entries: BracketEntryOption[];
  scoreMode: ScoreMode;
}) {
  if (shape === "tree") {
    const sides: { key: "winners" | "losers" | "final"; label: string }[] = [
      { key: "winners", label: "Winners Bracket" },
      { key: "losers", label: "Losers Bracket" },
      { key: "final", label: "Grand Final" },
    ];
    const present = sides.filter((s) => matches.some((m) => m.bracket === s.key));
    const single = present.length <= 1;
    const editable = slotsStillEditable(matches);
    const placedIds = new Set(
      matches
        .filter((m) => m.round === 1 && (m.bracket === "winners" || m.bracket === "final"))
        .flatMap((m) => m.participants.map((p) => p.entryId))
        .filter((id): id is number => id != null),
    );
    const pool = entries.filter((e) => !placedIds.has(e.id));
    return (
      <SlotsDndProvider tournamentId={tournamentId} editable={editable} entries={entries}>
        {editable && (
          <div className="adm-slot-panel">
            <div>
              <h3>Așezare participanți</h3>
              <p>Trage un participant din listă direct pe un slot din runda 1. Trage-l înapoi aici ca să-l scoți.</p>
            </div>
            <EntryPool entries={pool} />
          </div>
        )}
        {present.map((s) => {
          // Un loc pe care nu-l umple nimeni (bye pe ambele părți) nu e meci.
          const side = matches.filter((m) => m.bracket === s.key && !(m.status === "done" && m.participants.every((p) => !p.entryId)));
          return (
            <section key={s.key} className="adm-bracket-section">
              {!single && <h3 className="adm-bracket-side">{s.label}</h3>}
              <Columns matches={side} entries={entries} editable={editable} scoreMode={scoreMode} />
            </section>
          );
        })}
      </SlotsDndProvider>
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
                    <MatchCard key={m.id} m={m} entries={entries} editableSlots={false} scoreMode={scoreMode} />
                  ))}
                </div>
              </section>
            );
          })}
      <StandingsTable rows={standings} br={isBr} />
    </div>
  );
}
