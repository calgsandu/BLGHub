import Link from "next/link";
import { Radio, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../lib/db/queries/matches";
import { deriveStandings } from "../../../lib/tournament/workspace";
import { WorkspaceTabs } from "./WorkspaceTabs";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  open: "Deschis",
  closing: "Se închide",
  full: "Plin",
  past: "Trecut",
};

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
      <div className="adm-workspace-head">
        <div>
          <span className="adm-kicker">Workspace turneu</span>
          <h1>{t.name}</h1>
          <div className="adm-workspace-meta">
            <span className={`adm-badge is-${t.status}`}>{STATUS_LABEL[t.status] ?? t.status}</span>
            <span>{entries.length} participanți</span>
            {champion && <> · <Trophy size={14} className="ico-inline" aria-hidden /> <strong>{champion}</strong></>}
          </div>
        </div>
        <div className="adm-workspace-actions">
          <Link href={`/admin/tournaments/${tournamentId}/live`} className="adm-btn adm-btn-primary adm-btn-sm">
            <Radio size={15} aria-hidden /> Live
          </Link>
          <Link href={`/admin/tournaments/${tournamentId}/bracket`} className="adm-btn adm-btn-ghost adm-btn-sm">Sloturi bracket</Link>
        </div>
      </div>
      <WorkspaceTabs id={tournamentId} />
      <div className="adm-tab-panel">{children}</div>
    </div>
  );
}
