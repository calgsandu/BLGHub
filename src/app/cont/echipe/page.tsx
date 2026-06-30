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
      <div className="acc"><section className="acc-card">
        <p className="acc-empty">Profilul nu a putut fi încărcat. Reîncarcă pagina.</p>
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
      <section className="page-hero" style={{ paddingBottom: 18 }}>
        <h1>Echipele <span className="accent">mele</span></h1>
      </section>
      <div className="acc">
        {invitations.length > 0 && (
          <section className="acc-card acc-invite">
            <h2 className="acc-card-title">Invitații în așteptare</h2>
            {invitations.map((inv) => (
              <div key={inv.teamId} className="acc-row">
                <span className="acc-row-main">{inv.teamName}</span>
                <div className="acc-actions">
                  <form action={acceptInvite.bind(null, inv.teamId)}>
                    <button type="submit" className="btn-primary acc-btn-sm">Acceptă</button>
                  </form>
                  <form action={declineInvite.bind(null, inv.teamId)}>
                    <button type="submit" className="reg-btn-ghost acc-btn-sm">Refuză</button>
                  </form>
                </div>
              </div>
            ))}
          </section>
        )}

        {myTeams.length > 0 && (
          <section className="acc-card">
            <h2 className="acc-card-title">Căpitan</h2>
            {myTeams.map((t) => (
              <div key={t.id} className="acc-row">
                <span className="acc-row-main">{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                <Link href={`/cont/echipe/${t.id}`} className="acc-link" style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>Gestionează →</Link>
              </div>
            ))}
          </section>
        )}

        {memberships.length > 0 && (
          <section className="acc-card">
            <h2 className="acc-card-title">Echipe la care particip</h2>
            {memberships.map((t) => (
              <div key={t.id} className="acc-row">
                <Link href={`/cont/echipe/${t.id}`} className="acc-link acc-row-main">{t.name}{t.tag ? ` [${t.tag}]` : ""}</Link>
              </div>
            ))}
          </section>
        )}

        {myTeams.length === 0 && memberships.length === 0 && invitations.length === 0 && (
          <section className="acc-card">
            <p className="acc-empty">Nu faci parte din nicio echipă. Creează prima ta echipă mai jos.</p>
          </section>
        )}

        <div>
          <Link href="/cont/echipe/new" className="btn-primary" style={{ display: "inline-flex", textDecoration: "none" }}>
            + Echipă nouă
          </Link>
        </div>
      </div>
    </>
  );
}
