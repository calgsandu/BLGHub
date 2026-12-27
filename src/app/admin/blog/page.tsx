import Link from "next/link";
import { getAllPostRows } from "../../lib/db/queries/posts";
import { deletePost } from "./actions";
import { DeleteButton } from "../ui";
import { TableSearch } from "../TableSearch";
import { roFormat } from "../../lib/datetime";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Blog" };

export default async function BlogAdmin() {
  await requireAdmin();
  const rows = await getAllPostRows();
  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Blog</h1><p>{rows.length} articole publicate.</p></div>
        <Link href="/admin/blog/new" className="adm-btn adm-btn-primary">+ Articol nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty">
          <p>Niciun articol în baza de date. Blogul public afișează recap-urile demo până publici primul articol.</p>
          <Link href="/admin/blog/new" className="adm-btn adm-btn-ghost adm-btn-sm">Scrie primul articol</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <TableSearch targetId="tbl-posts" placeholder="Caută titlu, slug sau tag…" />
          <table id="tbl-posts" className="adm-table">
            <thead><tr><th>Titlu</th><th>Tag</th><th>Joc</th><th>Publicat</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/admin/blog/${p.id}`}>{p.title}</Link></td>
                  <td><span className="adm-badge is-tag no-dot">{p.tag}</span></td>
                  <td className="muted">{p.gameSlug ?? "—"}</td>
                  <td className="muted">{roFormat(p.publishedAt, { day: "2-digit", month: "short", year: "numeric" })}</td>
                  <td className="col-actions"><DeleteButton action={deletePost.bind(null, p.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
