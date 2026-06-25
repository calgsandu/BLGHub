import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { DeleteButton } from "../../../ui";
import { removeEntry } from "./actions";
import { EntryForm } from "./EntryForm";
import { SeedingList } from "./SeedingList";

export const dynamic = "force-dynamic";

const MODE_LABELS: Record<string, string> = { team: "Echipe", solo: "Solo" };

export default async function ParticipantsTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, players, teams, matches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    getPlayers(), getTeams(),
    getMatchesForTournament(tournamentId),
  ]);
  const seedRows = entries.map((e) => ({ id: e.id, name: e.displayName }));

  return (
    <div>
      <h2>Participanți · <span className={`adm-badge ${t.mode === "team" ? "is-team" : "is-solo"}`}>{MODE_LABELS[t.mode] ?? t.mode}</span></h2>

      {matches.length > 0 && (
        <div className="adm-msg adm-msg-warn">
          Bracket-ul e deja generat. Reordonarea seeding-ului are efect doar după regenerare (tab Bracket).
        </div>
      )}

      <h3>Seeding ({entries.length})</h3>
      {entries.length === 0 ? (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <div className="adm-empty"><p>Niciun participant înscris încă.</p></div>
        </div>
      ) : (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <SeedingList tournamentId={tournamentId} initial={seedRows} />
          <table className="adm-table" style={{ marginTop: 16 }}>
            <thead><tr><th>{t.mode === "team" ? "Echipă" : "Jucător"}</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.displayName}</td>
                  <td className="col-actions">
                    <DeleteButton action={removeEntry.bind(null, entry.id, tournamentId)} label="Elimină" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EntryForm tournamentId={tournamentId} mode={t.mode} players={players} teams={teams} />
    </div>
  );
}
