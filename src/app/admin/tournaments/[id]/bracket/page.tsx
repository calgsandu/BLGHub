import { Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { getCommentaryForTournament } from "../../../../lib/db/queries/live";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";
import { isEngineImplemented, getEngineShape } from "../../../../lib/tournament/engine";
import { getFormatById } from "../../../../lib/db/queries/formats";
import { deriveStandings } from "../../../../lib/tournament/workspace";
import { FaceitRanking } from "../../../../components/FaceitRanking";
import { DeleteButton } from "../../../ui";
import { removeEntry } from "../participants/actions";
import { EntryForm } from "../participants/EntryForm";
import { recalcRanking } from "../ranking/actions";
import { MatchLiveCard } from "../live/MatchLiveCard";
import { ResultsSummary } from "../live/ResultsSummary";
import {
  finalizeBracketSlotsAction,
  generateBracketAction,
  generateEmptyBracketAction,
  randomizeBracketSlotsAction,
  seedByEloAction,
} from "./actions";
import { BracketView } from "./BracketView";
import { requireAdmin } from "../../../../lib/auth/session";

export const dynamic = "force-dynamic";

export default async function BracketTab({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; recalc?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, fmt, allMatches, players, teams, commentsByMatch] = await Promise.all([
    getEntriesForTournament(tournamentId),
    t.formatId ? getFormatById(t.formatId) : Promise.resolve(undefined),
    getMatchesForTournament(tournamentId),
    getPlayers(), getTeams(),
    getCommentaryForTournament(tournamentId),
  ]);

  const supported = fmt ? isEngineImplemented(fmt.kind) : false;
  const shape = fmt && supported ? getEngineShape(fmt.kind) : "tree";
  const champion = deriveStandings(allMatches).champion;
  const hasBracket = allMatches.length > 0;
  // Un meci trecut automat (un singur participant) nu înseamnă că turneul a început.
  const started = allMatches.some((m) => (
    m.status === "live" || (m.status === "done" && m.participants.filter((p) => p.entryId).length > 1)
  ));
  const entryOptions = entries.map((entry) => ({ id: entry.id, displayName: entry.displayName }));

  const ORDER = { live: 0, pending: 1, done: 2 } as const;
  const playable = allMatches
    .filter((m) => m.participants.filter((p) => p.entryId).length === 2)
    .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const liveCount = playable.filter((m) => m.status === "live").length;

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h2>Bracket & meciuri</h2>
          <p>
            {fmt?.name ?? "Fără format"}, {entries.length} participanți
            {t.scoreMode === "winner_only" ? ", fără scor (doar câștigător)" : ""}
            {liveCount > 0 ? `, ${liveCount} live acum` : ""}
          </p>
        </div>
        <div className="adm-actions">
          {started && (
            <>
              <DeleteButton action={generateEmptyBracketAction.bind(null, tournamentId, true)} label="Regenerează gol" confirmLabel="Ștergi toate rezultatele?" />
              <DeleteButton action={generateBracketAction.bind(null, tournamentId, true)} label="Generează automat" confirmLabel="Ștergi toate rezultatele?" />
            </>
          )}
          {hasBracket && !started && (
            <>
              <form action={randomizeBracketSlotsAction.bind(null, tournamentId)}>
                <button type="submit" className="adm-btn adm-btn-primary">Randomizează sloturile</button>
              </form>
              <form action={finalizeBracketSlotsAction.bind(null, tournamentId)}>
                <button type="submit" className="adm-btn adm-btn-ghost">Aplică sloturile</button>
              </form>
              <form action={generateEmptyBracketAction.bind(null, tournamentId)}>
                <button type="submit" className="adm-btn adm-btn-ghost">Regenerează gol</button>
              </form>
              <form action={generateBracketAction.bind(null, tournamentId)}>
                <button type="submit" className="adm-btn adm-btn-ghost">Generează automat</button>
              </form>
              <form action={seedByEloAction.bind(null, tournamentId)}>
                <button
                  type="submit"
                  className="adm-btn adm-btn-ghost"
                  title="Seed 1 = cel mai mare elo FACEIT mediu; regenerează bracketul după"
                >
                  Seed după elo
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {sp.error && <div className="adm-msg adm-msg-err">{sp.error}</div>}
      {champion && <div className="adm-champion"><Trophy size={16} className="ico-inline" aria-hidden /> Campion: <strong>{champion}</strong></div>}

      <details className="adm-details" open={!hasBracket}>
        <summary>Participanți ({entries.length})</summary>
        <div className="adm-details-body">
          {entries.length > 0 ? (
            <div className="adm-split">
              <div className="adm-table-wrap is-flat">
                <table className="adm-table adm-table-fit">
                  <thead><tr><th>{t.mode === "team" ? "Echipă" : "Jucător"}</th><th className="col-actions"></th></tr></thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.displayName}</td>
                        <td className="col-actions">
                          {!started && <DeleteButton action={removeEntry.bind(null, entry.id, tournamentId)} label="Elimină" confirmLabel="Îl scoți din turneu?" />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <EntryForm tournamentId={tournamentId} mode={t.mode} players={players} teams={teams} />
            </div>
          ) : (
            <EntryForm tournamentId={tournamentId} mode={t.mode} players={players} teams={teams} />
          )}
        </div>
      </details>

      {!hasBracket ? (
        <div className="adm-table-wrap">
          <div className="adm-empty">
            {!fmt ? (
              <p>Setează un format la turneu (tab Setup) înainte de a genera bracket-ul.</p>
            ) : !supported ? (
              <p>Formatul „{fmt.name}” ({fmt.kind}) nu e încă suportat de generator.</p>
            ) : entries.length < 2 ? (
              <p>Înscrie cel puțin 2 participanți (sunt {entries.length}).</p>
            ) : (
              <>
                <p>Generează structura goală și trage participanții în sloturi, sau generează automat.</p>
                <div className="adm-actions">
                  <form action={generateEmptyBracketAction.bind(null, tournamentId)}>
                    <button type="submit" className="adm-btn adm-btn-primary">Generează bracket gol</button>
                  </form>
                  <form action={generateBracketAction.bind(null, tournamentId)}>
                    <button type="submit" className="adm-btn adm-btn-ghost">Generează automat</button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          <BracketView
            matches={allMatches}
            shape={shape}
            tournamentId={tournamentId}
            kind={fmt?.kind ?? "single_elim"}
            entries={entryOptions}
            scoreMode={t.scoreMode}
          />

          {playable.length > 0 && fmt?.kind !== "br_points" && (
            <section className="adm-matches-section">
              <div className="adm-section-head">
                <h2>Meciuri</h2>
              </div>
              <p className="adm-note">
                {t.scoreMode === "winner_only"
                  ? "Declară câștigătorul — bracket-ul avansează automat."
                  : "Scor cu ± sau introdus direct, apoi „Finalizează meciul” — bracket-ul avansează automat."}
              </p>
              <div className="adm-live-grid">
                {playable.map((m) => (
                  <MatchLiveCard
                    key={m.id}
                    m={m}
                    tournamentId={tournamentId}
                    comments={commentsByMatch[m.id] ?? []}
                    scoreMode={t.scoreMode}
                  />
                ))}
              </div>
            </section>
          )}

          <details className="adm-details">
            <summary>Rezultate & clasament</summary>
            <div className="adm-details-body">
              <ResultsSummary matches={allMatches} formatKind={fmt?.kind} />
            </div>
          </details>

          <details className="adm-details" open={!!sp.recalc}>
            <summary>Puncte ranking BLG & FACEIT</summary>
            <div className="adm-details-body">
              <p className="adm-note">
                Punctele de clasament se calculează din rezultatele turneului și se scalează după mărimea lui.
                Recalcularea înlocuiește punctele anterioare.
              </p>
              {sp.recalc && (
                <div className="adm-msg adm-msg-ok">Ranking recalculat — {sp.recalc} înregistrări jucător actualizate.</div>
              )}
              <form action={recalcRanking.bind(null, t.id)} style={{ margin: "12px 0 24px" }}>
                <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Recalculează puncte ranking</button>
              </form>
              <FaceitRanking championshipId={t.faceitChampionshipId ?? null} gameKey={t.faceitGameKey || "cs2"} />
            </div>
          </details>
        </>
      )}
    </div>
  );
}
