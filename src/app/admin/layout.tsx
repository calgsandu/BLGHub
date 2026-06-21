import "./admin.css";
import { requireAdmin } from "../lib/auth/session";
import { signOutAction } from "../lib/auth/actions";
import { AdminNav } from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const initial = (user.email?.[0] ?? "A").toUpperCase();

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <span className="adm-dot" />
          BL<b>G</b>&nbsp;Admin
        </div>
        <nav>
          <AdminNav />
        </nav>
        <div className="adm-sidebar-foot">BLG Hub · panou de administrare</div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <span className="adm-topbar-title">Administrare</span>
          <div className="adm-topbar-right">
            <span className="adm-user">
              <span className="adm-avatar">{initial}</span>
              {user.email}
            </span>
            <form action={signOutAction}>
              <button type="submit" className="adm-btn adm-btn-ghost adm-btn-sm">Ieși</button>
            </form>
          </div>
        </header>
        <main className="adm-content">{children}</main>
      </div>
    </div>
  );
}
