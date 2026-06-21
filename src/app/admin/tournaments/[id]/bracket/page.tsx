import Link from "next/link";
import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament, type MatchView } from "../../../../lib/db/queries/matches";
import { isEngineImplemented } from "../../../../lib/tournament/engine";
import { getFormatById } from "../../../../lib/db/queries/formats";
import { generateBracketAction } from "./actions";
import { MatchScoreForm } from "./MatchScoreForm";

export const dynamic = "force-dynamic";

function MatchCard({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
  const p1 = m.participants.find((p) => p.slot === 1);
  const p2 = m.participants.find((p) => p.slot === 2);
  const ready = !!p1?.entryId && !!p2?.entryId && m.status !== "done";
  const cls = `adm-match${m.status === "live" ? " is-live" : ""}${m.bracket === "final" ? " is-final" : ""}`;
  const row = (p: typeof p1) => (
    <div className={`adm-match-row${p?.isWinner ? " is-win" : ""}`}>
      <span className={`nm${p?.entryId ? "" : " tbd"}`}>{p?.name ?? "TBD"}</span>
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

export default async function BracketPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, fmt, allMatches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    t.formatId ? getFormatById(t.formatId) : Promise.resolve(undefined),
    getMatchesForTournament(tournamentId),
  ]);

  const supported = fmt ? isEngineImplemented(fmt.kind) : false;

  // group matches into round columns
  const rounds = [...new Set(allMatches.map((m) => m.round))].sort((a, b) => a - b);
  const byRound = rounds.map((r) => ({
    round: r,
    label: allMatches.find((m) => m.round === r)?.roundLabel ?? `Runda ${r}`,
    matches: allMatches.filter((m) => m.round === r).sort((a, b) => a.position - b.position),
  }));

  return (
    <div>
      <Link href="/admin/tournaments" className="adm-back">← Înapoi la turnee</Link>
      <div className="adm-page-head">
        <div>
          <h1>{t.name} · Bracket</h1>
          <p>{entries.length} participanți · format: {fmt?.name ?? "—"}</p>
        </div>
        {allMatches.length > 0 && (
          <form action={generateBracketAction.bind(null, tournamentId)}>
            <button type="submit" className="adm-btn adm-btn-ghost">Regenerează</button>
          </form>
        )}
      </div>

      {sp.error && <div className="adm-msg adm-msg-err">{sp.error}</div>}

      {allMatches.length === 0 ? (
        <div className="adm-table-wrap">
          <div className="adm-empty">
            {!fmt ? (
              <p>Setează un format la turneu înainte de a genera bracket-ul.</p>
            ) : !supported ? (
              <p>Formatul „{fmt.name}" ({fmt.kind}) nu e încă suportat de generator.</p>
            ) : entries.length < 2 ? (
              <p>Înscrie cel puțin 2 participanți (sunt {entries.length}).</p>
            ) : (
              <>
                <p>Bracket negenerat. {entries.length} participanți gata.</p>
                <form action={generateBracketAction.bind(null, tournamentId)}>
                  <button type="submit" className="adm-btn adm-btn-primary">Generează bracket</button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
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
      )}
    </div>
  );
}
