import Link from "next/link";
import { getRegistrations } from "../../lib/db/queries/registrations";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = { pending: "În așteptare", approved: "Aprobată", rejected: "Respinsă" };
const STATUS_CLS: Record<string, string> = { pending: "is-closing", approved: "is-open", rejected: "is-past" };

export default async function RegistrationsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ status?: "pending" | "approved" | "rejected" }>;
}) {
  const sp = await searchParams;
  const rows = await getRegistrations(sp.status);
  const tabs: { key?: "pending" | "approved" | "rejected"; label: string }[] = [
    { key: "pending", label: "În așteptare" },
    { key: "approved", label: "Aprobate" },
    { key: "rejected", label: "Respinse" },
    { key: undefined, label: "Toate" },
  ];

  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Înscrieri</h1><p>{rows.length} înscrieri{sp.status ? ` · ${STATUS_LABEL[sp.status]}` : ""}.</p></div>
      </div>

      <div className="adm-filter-tabs">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.key ? `/admin/registrations?status=${t.key}` : "/admin/registrations"}
            className={`adm-btn adm-btn-sm ${(sp.status ?? undefined) === t.key ? "adm-btn-primary" : "adm-btn-ghost"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Nicio înscriere aici.</p></div></div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Participant</th><th>Turneu</th><th>Mod</th><th>Jucători</th><th>Status</th><th>Data</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/admin/registrations/${r.id}`}>{r.mode === "team" ? (r.teamName ?? "—") : r.captainName}</Link></td>
                  <td className="muted">{r.tournamentName}</td>
                  <td className="muted">{r.mode === "team" ? "Echipă" : "Solo"}</td>
                  <td className="muted">{r.roster.length}</td>
                  <td><span className={`adm-badge ${STATUS_CLS[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="muted">{r.createdAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="col-actions"><Link href={`/admin/registrations/${r.id}`} className="adm-btn adm-btn-ghost adm-btn-sm">Deschide</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
