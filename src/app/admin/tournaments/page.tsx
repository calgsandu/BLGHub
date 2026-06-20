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
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Turnee</h1>
        <Link href="/admin/tournaments/new" className="btn-primary">+ Turneu nou</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", opacity: 0.6 }}>
            <th>Nume</th>
            <th>Joc</th>
            <th>Mod</th>
            <th>Status</th>
            <th>Dată</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/tournaments/${t.id}`}>{t.name}</Link></td>
              <td>{t.gameName}</td>
              <td>{MODE_LABELS[t.mode] ?? t.mode}</td>
              <td>{STATUS_LABELS[t.status] ?? t.status}</td>
              <td>
                {t.startsAt
                  ? new Date(t.startsAt).toLocaleString("ro-RO", { dateStyle: "short", timeStyle: "short" })
                  : "—"}
              </td>
              <td style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Link href={`/admin/tournaments/${t.id}/entries`}>Înscrieri</Link>
                <DeleteButton action={deleteTournament.bind(null, t.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
