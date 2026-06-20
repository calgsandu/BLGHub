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
      <Link href="/admin/tournaments" style={{ fontSize: 13, opacity: 0.6 }}>← Înapoi la turnee</Link>
      <h1 style={{ marginTop: 12, marginBottom: 4 }}>{t.name}</h1>
      <p style={{ fontSize: 13, opacity: 0.6, marginBottom: 24 }}>
        Mod: {MODE_LABELS[t.mode] ?? t.mode}
      </p>

      <h2 style={{ marginBottom: 12 }}>Participanți înscriși ({entries.length})</h2>
      {entries.length === 0 ? (
        <p style={{ opacity: 0.5, marginBottom: 24 }}>Niciun participant înscris încă.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 32 }}>
          <thead>
            <tr style={{ textAlign: "left", opacity: 0.6, borderBottom: "1px solid var(--line, #333)" }}>
              <th style={{ padding: "6px 12px 6px 0" }}>Nume</th>
              <th style={{ padding: "6px 12px" }}>Seed</th>
              <th style={{ padding: "6px 0" }}></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} style={{ borderBottom: "1px solid var(--line, #222)" }}>
                <td style={{ padding: "8px 12px 8px 0" }}>{entry.displayName}</td>
                <td style={{ padding: "8px 12px" }}>{entry.seed ?? "—"}</td>
                <td style={{ padding: "8px 0", textAlign: "right" }}>
                  <DeleteButton action={removeEntry.bind(null, entry.id, tournamentId)} label="Elimină" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <EntryForm tournamentId={tournamentId} mode={t.mode} players={players} teams={teams} />
    </div>
  );
}
