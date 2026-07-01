import { Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { isEngineImplemented, getEngineShape } from "../../../../lib/tournament/engine";
import { getFormatById } from "../../../../lib/db/queries/formats";
import { deriveStandings } from "../../../../lib/tournament/workspace";
import {
  finalizeBracketSlotsAction,
  generateBracketAction,
  generateEmptyBracketAction,
  randomizeBracketSlotsAction,
} from "./actions";
import { BracketView } from "./BracketView";

export const dynamic = "force-dynamic";

export default async function BracketTab({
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
  const shape = fmt && supported ? getEngineShape(fmt.kind) : "tree";
  const champion = deriveStandings(allMatches).champion;

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <span className="adm-kicker">Bracket</span>
          <h2>Sloturi și meciuri</h2>
          <p>Format: {fmt?.name ?? "—"} · {entries.length} participanți înscriși.</p>
        </div>
        <div className="adm-actions">
          {allMatches.length > 0 && (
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
            </>
          )}
        </div>
      </div>

      {sp.error && <div className="adm-msg adm-msg-err">{sp.error}</div>}
      {champion && <div className="adm-champion"><Trophy size={16} className="ico-inline" aria-hidden /> Campion: <strong>{champion}</strong></div>}

      {allMatches.length === 0 ? (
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
                <p>Generează structura goală, apoi așază participanții în sloturi. Sau generează automat.</p>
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
        <BracketView
          matches={allMatches}
          shape={shape}
          tournamentId={tournamentId}
          kind={fmt?.kind ?? "single_elim"}
          entries={entries.map((entry) => ({ id: entry.id, displayName: entry.displayName }))}
        />
      )}
    </div>
  );
}
