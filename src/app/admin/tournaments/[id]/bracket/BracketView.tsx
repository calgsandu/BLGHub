import type { MatchView } from "../../../../lib/db/queries/matches";
import { MatchScoreForm } from "./MatchScoreForm";

function MatchCard({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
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
      {row(p1)}
      {row(p2)}
      {ready && <MatchScoreForm matchId={m.id} tournamentId={tournamentId} />}
      {m.status === "done" && <div className="adm-match-done">Final</div>}
    </div>
  );
}

export function BracketView({
  matches, shape, tournamentId,
}: {
  matches: MatchView[];
  shape: "tree" | "table";
  tournamentId: number;
}) {
  if (shape === "table") {
    return (
      <div className="adm-table-wrap">
        <div className="adm-empty"><p>Vizualizarea tabel pentru acest format vine în Sub-proiect B.</p></div>
      </div>
    );
  }
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const byRound = rounds.map((r) => ({
    round: r,
    label: matches.find((m) => m.round === r)?.roundLabel ?? `Runda ${r}`,
    matches: matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position),
  }));
  return (
    <div className="adm-bracket">
      {byRound.map((col) => (
        <div key={col.round} className="adm-bracket-col">
          <h3>{col.label}</h3>
          {col.matches.map((m) => (
            <MatchCard key={m.id} m={m} tournamentId={tournamentId} />
          ))}
        </div>
      ))}
    </div>
  );
}
