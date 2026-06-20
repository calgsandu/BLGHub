import Link from "next/link";
import { getGames } from "../../lib/db/queries/games";
import { deleteGame } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

export default async function GamesAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const rows = await getGames();
  return (
    <div>
      {sp.error === "in-use" && (
        <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}>
          Jocul nu poate fi șters: este folosit de un turneu.
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Jocuri</h1>
        <Link href="/admin/games/new" className="btn-primary">+ Joc nou</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Nume</th><th>Slug</th><th>Tag</th><th>Live</th><th></th></tr></thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/games/${g.id}`}>{g.name}</Link></td>
              <td>{g.slug}</td><td>{g.tag}</td><td>{g.live ? "●" : "—"}</td>
              <td><DeleteButton action={deleteGame.bind(null, g.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
