import Link from "next/link";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import {
  getPlayerByUserId, getMyRegistrations, getMyTotalPoints,
  getMyPrizeTournaments, getMyTeams, getTeamMemberships, getPendingInvitations,
} from "../lib/db/queries/account";
import { LogoutButton } from "../components/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu - BLG Hub" };

const STATUS_LABEL = { approved: "aprobat", rejected: "respins", pending: "în așteptare" } as const;

export default async function ContPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const player = await getPlayerByUserId(user.id);

  const [myRegs, myTeams, memberships, invitations, totalPoints, prizes] = player
    ? await Promise.all([
        getMyRegistrations(user.id),
        getMyTeams(player.id),
        getTeamMemberships(player.id),
        getPendingInvitations(player.id),
        getMyTotalPoints(player.id),
        getMyPrizeTournaments(player.id),
      ])
    : [[], [], [], [], 0, []] as const;

  const allTeams = [...myTeams, ...memberships];
  const approvedCount = myRegs.filter((r) => r.status === "approved").length;

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 18 }}>
        <h1>Bun venit, <span className="accent">{user.name ?? user.email}</span></h1>
      </section>

      <div className="acc">
        {isAdminEmail(user.email) && (
          <div className="acc-toolbar">
            <Link href="/admin" className="reg-btn-ghost acc-btn-sm">Admin panel →</Link>
          </div>
        )}

        {invitations.length > 0 && (
          <section className="acc-card acc-invite">
            <h2 className="acc-card-title">Invitații în echipă</h2>
            <p className="acc-empty">
              {invitations.map((inv) => inv.teamName).join(", ")} te-{invitations.length === 1 ? "a" : "au"} invitat.
            </p>
            <Link href="/cont/echipe" className="acc-cardlink">Vezi și răspunde →</Link>
          </section>
        )}

        <div className="acc-grid">
          <section className="acc-card">
            <h2 className="acc-card-title">Statistici</h2>
            <div className="acc-kpis">
              <div className="acc-kpi"><span className="acc-kpi-num">{totalPoints}</span><span className="acc-kpi-label">Puncte BLG</span></div>
              <div className="acc-kpi"><span className="acc-kpi-num">{approvedCount}</span><span className="acc-kpi-label">Turnee</span></div>
              <div className="acc-kpi"><span className="acc-kpi-num">{prizes.length}</span><span className="acc-kpi-label">Victorii</span></div>
            </div>
            <Link href="/clasament" className="acc-cardlink">Vezi clasamentul complet →</Link>
          </section>

          <section className="acc-card">
            <h2 className="acc-card-title">Echipele mele</h2>
            {allTeams.length === 0 ? (
              <p className="acc-empty">Nu faci parte din nicio echipă încă.</p>
            ) : (
              allTeams.map((t) => (
                <div key={t.id} className="acc-row">
                  <span className="acc-row-main">{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                  <span className="acc-role">{t.role === "captain" ? "căpitan" : "jucător"}</span>
                </div>
              ))
            )}
            <Link href="/cont/echipe" className="acc-cardlink">Gestionează echipele →</Link>
          </section>
        </div>

        <section className="acc-card">
          <h2 className="acc-card-title">Turneele mele</h2>
          {myRegs.length === 0 ? (
            <p className="acc-empty">
              Nu ai participat la niciun turneu.{" "}
              <Link href="/turnee" className="acc-link" style={{ color: "var(--blg-purple-300)" }}>Vezi turneele active →</Link>
            </p>
          ) : (
            myRegs.map((r) => (
              <div key={r.id} className="acc-row">
                <span className="acc-row-main">
                  <Link href={`/turnee/${r.tournamentSlug}`} className="acc-link">{r.tournamentName}</Link>
                  {r.mode === "team" && r.teamName && <span className="acc-sub"> · {r.teamName}</span>}
                </span>
                <span className="acc-badge" data-s={r.status}>{STATUS_LABEL[r.status]}</span>
              </div>
            ))
          )}
        </section>

        {prizes.length > 0 && (
          <section className="acc-card">
            <h2 className="acc-card-title">Premii</h2>
            {prizes.map((p) => (
              <div key={p.id} className="acc-row">
                <Link href={`/turnee/${p.slug}`} className="acc-link acc-row-main">{p.name}</Link>
                {p.prize && <span style={{ color: "var(--blg-purple-300)" }}>{p.prize}</span>}
              </div>
            ))}
          </section>
        )}

        <section className="acc-card">
          <h2 className="acc-card-title">Profil</h2>
          <p className="acc-profile-meta">
            Email: <strong>{user.email}</strong>
            {player?.faceitNickname && <> · FACEIT: <strong>{player.faceitNickname}</strong></>}
          </p>
          <LogoutButton className="reg-btn-ghost acc-btn-sm" />
        </section>
      </div>
    </>
  );
}
