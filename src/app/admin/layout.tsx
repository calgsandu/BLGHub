import { requireAdmin } from "../lib/auth/session";
import { signOutAction } from "../lib/auth/actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div style={{ minHeight: "100dvh", padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <strong>BLG Admin</strong>
        <span style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <span style={{ opacity: 0.7, fontSize: 14 }}>{user.email}</span>
          <form action={signOutAction}>
            <button type="submit" className="btn-primary">Ieși</button>
          </form>
        </span>
      </header>
      {children}
    </div>
  );
}
