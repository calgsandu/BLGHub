import Link from "next/link";
import { getGames } from "../../lib/db/queries/games";
import { deleteGame } from "./actions";
import { DeleteButton } from "../ui";
import { TableSearch } from "../TableSearch";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jocuri" };

export default async function GamesAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await getGames();
  return (
    <div>
      {sp.error === "in-use" && (
        <div className="adm-msg adm-msg-err">Jocul nu poate fi șters: este folosit de un turneu.</div>
      )}
      <div className="adm-page-head">
        <div><h1>Jocuri</h1><p>{rows.length} jocuri în catalog.</p></div>
        <Link href="/admin/games/new" className="adm-btn adm-btn-primary">+ Joc nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun joc încă.</p>
          <Link href="/admin/games/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă primul joc</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <TableSearch targetId="tbl-games" placeholder="Caută joc, slug sau tag…" />
          <table id="tbl-games" className="adm-table">
            <thead><tr><th>Joc</th><th>Slug</th><th>Tag</th><th>Live</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-swatch" style={{ background: g.tint }} />
                      <Link href={`/admin/games/${g.id}`}>{g.name}</Link>
                    </span>
                  </td>
                  <td className="muted">{g.slug}</td>
                  <td><span className="adm-badge is-tag no-dot">{g.tag}</span></td>
                  <td>{g.live ? <span className="adm-badge is-open">Live</span> : <span className="muted">—</span>}</td>
                  <td className="col-actions"><DeleteButton action={deleteGame.bind(null, g.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
