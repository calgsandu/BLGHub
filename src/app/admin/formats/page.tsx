import Link from "next/link";
import { getFormats } from "../../lib/db/queries/formats";
import { deleteFormat } from "./actions";
import { DeleteButton } from "../ui";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Formate" };

const KIND_LABEL: Record<string, string> = {
  single_elim: "Single elim", double_elim: "Double elim", round_robin: "Round robin",
  groups_ko: "Grupe + KO", swiss: "Swiss", br_points: "BR, puncte",
};

function fmtParams(p: unknown): string {
  if (!p || typeof p !== "object") return "—";
  const entries = Object.entries(p as Record<string, unknown>);
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => `${k}: ${v}`).join(", ");
}

export default async function FormatsAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await getFormats();
  return (
    <div>
      {sp.error === "in-use" && (
        <div className="adm-msg adm-msg-err">Formatul nu poate fi șters: este folosit de un turneu.</div>
      )}
      <div className="adm-page-head">
        <div><h1>Formate</h1><p>Preseturi de format pentru turnee.</p></div>
        <Link href="/admin/formats/new" className="adm-btn adm-btn-primary">+ Format nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun format încă.</p>
          <Link href="/admin/formats/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă primul format</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Nume</th><th>Tip</th><th>Parametri</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.id}>
                  <td><Link href={`/admin/formats/${f.id}`}>{f.name}</Link></td>
                  <td><span className="adm-badge is-tag no-dot">{KIND_LABEL[f.kind] ?? f.kind}</span></td>
                  <td className="muted">{fmtParams(f.params)}</td>
                  <td className="col-actions"><DeleteButton action={deleteFormat.bind(null, f.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
