import { requireAdmin, isAdminEmail } from "../../lib/auth/session";
import { getAuthUsers } from "../../lib/db/queries/users";
import { setAdmin } from "./actions";
import { TZ } from "../../lib/datetime";

export const dynamic = "force-dynamic";
export const metadata = { title: "Utilizatori" };

const fmt = new Intl.DateTimeFormat("ro-RO", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });

export default async function UsersAdmin() {
  const me = await requireAdmin();
  const rows = await getAuthUsers();
  const admins = rows.filter((u) => u.role === "admin" || isAdminEmail(u.email)).length;

  return (
    <div>
      <div className="adm-page-head">
        <div><h1>Utilizatori</h1><p>{rows.length} conturi, {admins} cu acces admin.</p></div>
      </div>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Cont</th><th>Acces</th><th>Înregistrat</th><th className="col-actions"></th></tr></thead>
          <tbody>
            {rows.map((u) => {
              const viaEnv = isAdminEmail(u.email);
              const isAdmin = viaEnv || u.role === "admin";
              return (
                <tr key={u.id}>
                  <td>
                    <span className="adm-cell">
                      <span className="adm-ava">{(u.email[0] ?? "?").toUpperCase()}</span>
                      <span>
                        <strong>{u.email}</strong>
                        {u.name && <small className="muted"> · {u.name}</small>}
                        {!u.emailVerified && <small className="muted"> · neverificat</small>}
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={`adm-badge no-dot ${isAdmin ? "is-full" : "is-tag"}`}>
                      {isAdmin ? "Admin" : "Utilizator"}
                    </span>
                    {viaEnv && <small className="muted"> ADMIN_EMAILS</small>}
                  </td>
                  <td className="muted">{fmt.format(new Date(u.createdAt))}</td>
                  <td className="col-actions">
                    {viaEnv || u.id === me.id ? (
                      <span className="muted">—</span>
                    ) : (
                      <form action={setAdmin.bind(null, u.id, !isAdmin)}>
                        <button type="submit" className="adm-btn adm-btn-ghost adm-btn-sm">
                          {isAdmin ? "Scoate admin" : "Fă admin"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
