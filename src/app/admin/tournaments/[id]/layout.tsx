import Link from "next/link";
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../lib/db/queries/matches";
import { deriveStandings } from "../../../lib/tournament/workspace";
import { WorkspaceTabs } from "./WorkspaceTabs";

export const dynamic = "force-dynamic";

export default async function TournamentWorkspaceLayout({
  params, children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, matches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    getMatchesForTournament(tournamentId),
  ]);
  const champion = deriveStandings(matches).champion;

  return (
    <div>
      <Link href="/admin/tournaments" className="adm-back">← Înapoi la turnee</Link>
      <div className="adm-page-head">
        <div>
          <h1>{t.name}</h1>
          <p>
            {entries.length} participanți
            {champion && <> · 🏆 <strong>{champion}</strong></>}
          </p>
        </div>
      </div>
      <WorkspaceTabs id={tournamentId} />
      <div className="adm-tab-panel">{children}</div>
    </div>
  );
}
