import Link from "next/link";
import { getTournamentAdminList } from "../../lib/db/queries/tournaments";
import { deleteTournament } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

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
  const rows = await getTournamentAdminList();
  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Turnee</h1><p>{rows.length} turnee în total.</p></div>
        <Link href="/admin/tournaments/new" className="adm-btn adm-btn-primary">+ Turneu nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun turneu încă.</p>
          <Link href="/admin/tournaments/new" className="adm-btn adm-btn-ghost adm-btn-sm">Creează primul turneu</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Turneu</th><th>Joc</th><th>Mod</th><th>Status</th><th>Dată</th><th className="col-actions"></th></tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/admin/tournaments/${t.id}`}>{t.name}</Link></td>
                  <td className="muted">{t.gameName}</td>
                  <td><span className={`adm-badge ${t.mode === "team" ? "is-team" : "is-solo"}`}>{MODE_LABELS[t.mode] ?? t.mode}</span></td>
                  <td><span className={`adm-badge is-${t.status}`}>{STATUS_LABELS[t.status] ?? t.status}</span></td>
                  <td className="num">
                    {t.startsAt
                      ? new Date(t.startsAt).toLocaleString("ro-RO", { dateStyle: "short", timeStyle: "short" })
                      : "—"}
                  </td>
                  <td className="col-actions">
                    <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
                      <Link href={`/admin/tournaments/${t.id}/participants`} className="adm-rowlink">Înscrieri</Link>
                      <Link href={`/admin/tournaments/${t.id}/bracket`} className="adm-rowlink">Bracket</Link>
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
