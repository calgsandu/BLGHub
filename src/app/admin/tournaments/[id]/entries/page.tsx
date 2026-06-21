import { notFound } from "next/navigation";
import Link from "next/link";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";
import { DeleteButton } from "../../../ui";
import { removeEntry } from "./actions";
import { EntryForm } from "./EntryForm";

export const dynamic = "force-dynamic";

const MODE_LABELS: Record<string, string> = {
  team: "Echipe",
  solo: "Solo",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function TournamentEntriesPage({ params }: Props) {
  const { id } = await params;
  const tournamentId = Number(id);

  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, players, teams] = await Promise.all([
    getEntriesForTournament(tournamentId),
    getPlayers(),
    getTeams(),
  ]);

  return (
    <div>
      <Link href="/admin/tournaments" className="adm-back">← Înapoi la turnee</Link>
      <div className="adm-page-head">
        <div>
          <h1>{t.name}</h1>
          <p>Înscrieri · <span className={`adm-badge ${t.mode === "team" ? "is-team" : "is-solo"}`}>{MODE_LABELS[t.mode] ?? t.mode}</span></p>
        </div>
      </div>

      <h2>Participanți înscriși ({entries.length})</h2>
      {entries.length === 0 ? (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <div className="adm-empty"><p>Niciun participant înscris încă.</p></div>
        </div>
      ) : (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <table className="adm-table">
            <thead><tr><th>{t.mode === "team" ? "Echipă" : "Jucător"}</th><th>Seed</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.displayName}</td>
                  <td className="num">{entry.seed ?? "—"}</td>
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
