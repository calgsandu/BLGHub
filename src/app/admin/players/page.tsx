import Link from "next/link";
import { getPlayers } from "../../lib/db/queries/players";
import { deletePlayer, syncAllPlayersFaceit } from "./actions";
import { DeleteButton } from "../ui";
import { TableSearch } from "../TableSearch";
import { requireAdmin } from "../../lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jucători" };

export default async function PlayersAdmin({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await getPlayers();
  return (
    <div>
      {sp.error === "in-use" && (
        <div className="adm-msg adm-msg-err">Jucătorul nu poate fi șters: este câștigătorul unui turneu.</div>
      )}
      {sp.error === "no-faceit-key" && (
        <div className="adm-msg adm-msg-err">Setează FACEIT_API_KEY în .env.local pentru sincronizare.</div>
      )}
      {sp.ok?.startsWith("sync-") && (
        <div className="adm-msg adm-msg-ok">FACEIT sincronizat — {sp.ok.slice(5)} jucători actualizați.</div>
      )}
      <div className="adm-page-head">
        <div><h1>Jucători</h1><p>{rows.length} jucători înregistrați.</p></div>
        <div className="adm-actions">
          <form action={syncAllPlayersFaceit}>
            <button type="submit" className="adm-btn adm-btn-ghost">Sync FACEIT (toți)</button>
          </form>
          <Link href="/admin/players/new" className="adm-btn adm-btn-primary">+ Jucător nou</Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun jucător încă.</p>
          <Link href="/admin/players/new" className="adm-btn adm-btn-ghost adm-btn-sm">Adaugă primul jucător</Link></div></div>
      ) : (
        <div className="adm-table-wrap">
          <TableSearch targetId="tbl-players" placeholder="Caută jucător, gamertag, țară…" />
          <table id="tbl-players" className="adm-table">
            <thead><tr><th>Jucător</th><th>Gamertag</th><th>Țară</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-ava">{p.avatarUrl ? <img src={p.avatarUrl} alt="" /> : (p.name[0] ?? "?").toUpperCase()}</span>
                      <Link href={`/admin/players/${p.id}`}>{p.name}</Link>
                    </span>
                  </td>
                  <td className="muted">{p.gamertag ?? "—"}</td>
                  <td className="muted">{p.country ?? "—"}</td>
                  <td className="col-actions"><DeleteButton action={deletePlayer.bind(null, p.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
