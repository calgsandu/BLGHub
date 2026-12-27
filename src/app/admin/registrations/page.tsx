import Link from "next/link";
import { getRegistrations } from "../../lib/db/queries/registrations";
import { CloseCheckinButton } from "./CloseCheckinButton";
import { roFormat } from "../../lib/datetime";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Înscrieri" };

const STATUS_LABEL: Record<string, string> = { pending: "În așteptare", approved: "Aprobată", rejected: "Respinsă" };
const STATE_LABEL: Record<string, string> = {
  draft: "Draft", complete: "Roster complet", pending: "În review", approved: "Aprobată",
  rejected: "Respinsă", waitlisted: "Listă așteptare", checked_in: "Check-in ✓", no_show: "No-show",
};
const STATE_CLS: Record<string, string> = {
  draft: "is-past", complete: "is-closing", pending: "is-closing", approved: "is-open",
  rejected: "is-past", waitlisted: "is-closing", checked_in: "is-open", no_show: "is-past",
};

export default async function RegistrationsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ status?: "pending" | "approved" | "rejected" }>;
}) {
  await requireAdmin();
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
        <div><h1>Înscrieri</h1><p>{rows.length} înscrieri{sp.status ? `, ${STATUS_LABEL[sp.status]}` : ""}.</p></div>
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

      {sp.status === "approved" && rows.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "12px 0" }}>
          {[...new Map(rows.map((r) => [r.tournamentId, r.tournamentName])).entries()].map(([tid, name]) => (
            <CloseCheckinButton key={tid} tournamentId={tid} name={name} />
          ))}
        </div>
      )}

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
                  <td>
                    <span className={`adm-badge ${STATE_CLS[r.state] ?? "is-past"}`}>
                      {STATE_LABEL[r.state] ?? r.state}
                      {r.state === "waitlisted" && r.waitlistPosition != null && ` #${r.waitlistPosition}`}
                    </span>
                  </td>
                  <td className="muted">{roFormat(r.createdAt, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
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
