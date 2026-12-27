import Link from "next/link";
import { getPartners } from "../../lib/db/queries/partners";
import { deletePartner } from "./actions";
import { DeleteButton } from "../ui";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Parteneri" };

const TIER_LABEL: Record<string, string> = {
  principal: "Principal",
  media: "Media",
  partener: "Partener",
};

export default async function PartnersAdmin() {
  await requireAdmin();
  const rows = await getPartners();
  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Parteneri</h1><p>{rows.length} parteneri.</p></div>
        <Link href="/admin/partners/new" className="adm-btn adm-btn-primary">+ Partener nou</Link>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun partener încă.</p>
          <Link href="/admin/partners/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă primul partener</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Partener</th><th>Categorie</th><th>Link</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-ava">{p.logoUrl ? <img src={p.logoUrl} alt="" /> : (p.name[0] ?? "?").toUpperCase()}</span>
                      <Link href={`/admin/partners/${p.id}`}>{p.name}</Link>
                    </span>
                  </td>
                  <td className="muted">{TIER_LABEL[p.tier] ?? p.tier}</td>
                  <td className="muted">{p.url ?? "—"}</td>
                  <td className="col-actions"><DeleteButton action={deletePartner.bind(null, p.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
