import Link from "next/link";
import { getRosterMembers } from "../../lib/db/queries/roster";
import { deleteRosterMember } from "./actions";
import { DeleteButton } from "../ui";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipa BLG" };

export default async function RosterAdmin() {
  await requireAdmin();
  const rows = await getRosterMembers();
  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Echipa BLG</h1><p>{rows.length} membri în roster-ul oficial (pagina /echipa).</p></div>
        <Link href="/admin/roster/new" className="adm-btn adm-btn-primary">+ Membru nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun membru încă.</p>
          <Link href="/admin/roster/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă primul membru</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Handle</th><th>Rol</th><th>Joc</th><th>FACEIT</th><th>Status</th><th>Ordine</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-swatch" style={{ background: m.accent }} />
                      <Link href={`/admin/roster/${m.id}`}>{m.handle}</Link>
                    </span>
                  </td>
                  <td className="muted">{m.role}</td>
                  <td><span className="adm-badge is-tag no-dot">{m.game}</span></td>
                  <td className="muted">{m.faceitNickname ?? "—"}</td>
                  <td className="muted">{m.status ?? "—"}</td>
                  <td className="muted">{m.sortOrder}</td>
                  <td className="col-actions"><DeleteButton action={deleteRosterMember.bind(null, m.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
