import Link from "next/link";
import { getTeams } from "../../lib/db/queries/teams";
import { deleteTeam } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

export default async function TeamsAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const rows = await getTeams();
  return (
    <div>
      {sp.error === "in-use" && (
        <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}>
          Echipa nu poate fi ștearsă: este câștigătoarea unui turneu.
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Echipe</h1>
        <Link href="/admin/teams/new" className="btn-primary">+ Echipă nouă</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Nume</th><th>Tag</th><th></th></tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/teams/${t.id}`}>{t.name}</Link></td>
              <td>{t.tag ?? "—"}</td>
              <td><DeleteButton action={deleteTeam.bind(null, t.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
