import Link from "next/link";
import { getTeams } from "../../lib/db/queries/teams";
import { deleteTeam } from "./actions";
import { DeleteButton } from "../ui";
import { TableSearch } from "../TableSearch";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipe" };

export default async function TeamsAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await getTeams();
  return (
    <div>
      {sp.error === "in-use" && (
        <div className="adm-msg adm-msg-err">Echipa nu poate fi ștearsă: este câștigătoarea unui turneu.</div>
      )}
      <div className="adm-page-head">
        <div><h1>Echipe</h1><p>{rows.length} echipe.</p></div>
        <Link href="/admin/teams/new" className="adm-btn adm-btn-primary">+ Echipă nouă</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Nicio echipă încă.</p>
          <Link href="/admin/teams/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă prima echipă</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <TableSearch targetId="tbl-teams" placeholder="Caută echipă sau tag…" />
          <table id="tbl-teams" className="adm-table">
            <thead><tr><th>Echipă</th><th>Tag</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-ava">{t.logoUrl ? <img src={t.logoUrl} alt="" /> : (t.name[0] ?? "?").toUpperCase()}</span>
                      <Link href={`/admin/teams/${t.id}`}>{t.name}</Link>
                    </span>
                  </td>
                  <td>{t.tag ? <span className="adm-badge is-tag no-dot">{t.tag}</span> : <span className="muted">—</span>}</td>
                  <td className="col-actions"><DeleteButton action={deleteTeam.bind(null, t.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
