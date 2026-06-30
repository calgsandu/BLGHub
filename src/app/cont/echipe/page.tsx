import Link from "next/link";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId, getMyTeams, getTeamMemberships, getPendingInvitations } from "../../lib/db/queries/account";
import { acceptInvite, declineInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipele mele - BLG Hub" };

export default async function EchipePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return (
      <div className="ls-wrap"><section className="ls-section">
        <p style={{ color: "var(--fg-3)" }}>Profilul nu a putut fi încărcat.</p>
      </section></div>
    );
  }

  const [myTeams, memberships, invitations] = await Promise.all([
    getMyTeams(player.id),
    getTeamMemberships(player.id),
    getPendingInvitations(player.id),
  ]);

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Echipele <span className="accent">mele</span></h1>
      </section>
      <div className="ls-wrap">
        {invitations.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invitații în așteptare</h2>
            {invitations.map((inv) => (
              <div key={inv.teamId} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <span style={{ flex: 1 }}>{inv.teamName}</span>
                <form action={acceptInvite.bind(null, inv.teamId)}>
                  <button type="submit" className="btn-primary" style={{ padding: "4px 12px", fontSize: 13 }}>Acceptă</button>
                </form>
                <form action={declineInvite.bind(null, inv.teamId)}>
                  <button type="submit" className="reg-btn-ghost" style={{ padding: "4px 12px", fontSize: 13 }}>Refuză</button>
                </form>
              </div>
            ))}
          </section>
        )}

        {myTeams.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Echipele mele (căpitan)</h2>
            {myTeams.map((t) => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <span>{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                <Link href={`/cont/echipe/${t.id}`} style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>Gestionează →</Link>
              </div>
            ))}
          </section>
        )}

        {memberships.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Echipe la care particip</h2>
            {memberships.map((t) => (
              <div key={t.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/cont/echipe/${t.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                  {t.name}{t.tag ? ` [${t.tag}]` : ""}
                </Link>
              </div>
            ))}
          </section>
        )}

        <Link href="/cont/echipe/new" className="btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>
          + Echipă nouă
        </Link>
      </div>
    </>
  );
}
