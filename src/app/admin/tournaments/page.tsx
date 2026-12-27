import Link from "next/link";
import { Plus, Trophy } from "lucide-react";
import { getTournamentAdminList } from "../../lib/db/queries/tournaments";
import { deleteTournament } from "./actions";
import { DeleteButton } from "../ui";
import { TableSearch } from "../TableSearch";
import { roFormat } from "../../lib/datetime";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Turnee" };

const STATUS_LABELS: Record<string, string> = {
  open: "Deschis",
  closing: "Se închide",
  full: "Plin",
  past: "Trecut",
};

const MODE_LABELS: Record<string, string> = {
  team: "Echipe",
  solo: "Solo",
};

export default async function TournamentsAdmin() {
  await requireAdmin();
  const rows = await getTournamentAdminList();
  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h1>Turnee</h1>
          <p>{rows.length} turnee</p>
        </div>
        <Link href="/admin/tournaments/new" className="adm-btn adm-btn-primary">
          <Plus size={16} aria-hidden /> Turneu nou
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><Trophy size={30} aria-hidden /><p>Niciun turneu încă.</p>
          <Link href="/admin/tournaments/new" className="adm-btn adm-btn-ghost adm-btn-sm">Creează primul turneu</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <TableSearch targetId="tbl-tournaments" placeholder="Caută turneu, joc sau status…" />
          <table id="tbl-tournaments" className="adm-table">
            <thead>
              <tr><th>Turneu</th><th>Joc</th><th>Status</th><th>Dată</th><th>Acces rapid</th><th className="col-actions"></th></tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Link href={`/admin/tournaments/${t.id}`} className="adm-strong-link">{t.name}</Link>
                    <span className="adm-subline">{MODE_LABELS[t.mode] ?? t.mode}</span>
                  </td>
                  <td className="muted">{t.gameName}</td>
                  <td><span className={`adm-badge is-${t.status}`}>{STATUS_LABELS[t.status] ?? t.status}</span></td>
                  <td className="num">
                    {t.startsAt
                      ? roFormat(new Date(t.startsAt), { dateStyle: "short", timeStyle: "short" })
                      : "—"}
                  </td>
                  <td>
                    <div className="adm-ops">
                      <Link href={`/admin/tournaments/${t.id}/setup`}>Setup</Link>
                      <Link href={`/admin/tournaments/${t.id}/bracket`}>Bracket & Meciuri</Link>
                    </div>
                  </td>
                  <td className="col-actions">
                    <span className="adm-row-actions">
                      <DeleteButton action={deleteTournament.bind(null, t.id)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
