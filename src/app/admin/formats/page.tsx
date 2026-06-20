import Link from "next/link";
import { getFormats } from "../../lib/db/queries/formats";
import { deleteFormat } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

export default async function FormatsAdmin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const rows = await getFormats();
  return (
    <div>
      {sp.error === "in-use" && (
        <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}>
          Formatul nu poate fi șters: este folosit de un turneu.
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Formate turneu</h1>
        <Link href="/admin/formats/new" className="btn-primary">+ Format nou</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Nume</th><th>Tip</th><th>Params</th><th></th></tr></thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/formats/${f.id}`}>{f.name}</Link></td>
              <td>{f.kind}</td>
              <td>{JSON.stringify(f.params)}</td>
              <td><DeleteButton action={deleteFormat.bind(null, f.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
