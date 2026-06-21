import Link from "next/link";
import { getPlayers } from "../../lib/db/queries/players";
import { deletePlayer } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

export default async function PlayersAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const rows = await getPlayers();
  return (
    <div>
      {sp.error === "in-use" && (
        <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}>
          Jucătorul nu poate fi șters: este câștigătorul unui turneu.
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Jucători</h1>
        <Link href="/admin/players/new" className="btn-primary">+ Jucător nou</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Nume</th><th>Gamertag</th><th>Țară</th><th></th></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/players/${p.id}`}>{p.name}</Link></td>
              <td>{p.gamertag ?? "—"}</td>
              <td>{p.country ?? "—"}</td>
              <td><DeleteButton action={deletePlayer.bind(null, p.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
