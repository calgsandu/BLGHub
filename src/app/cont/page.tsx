import Link from "next/link";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import {
  getPlayerByUserId, getMyRegistrations, getMyTotalPoints,
  getMyPrizeTournaments, getMyTeams, getTeamMemberships, getPendingInvitations,
} from "../lib/db/queries/account";
import { signOutAction } from "../lib/auth/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu - BLG Hub" };

export default async function ContPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează că ajungem aici logați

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

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Bun venit, <span className="accent">{user.name ?? user.email}</span></h1>
      </section>

      <div className="ls-wrap">
        {isAdminEmail(user.email) && (
          <div style={{ marginBottom: 16, textAlign: "right" }}>
            <Link href="/admin" className="nav-ghost">→ Admin panel</Link>
          </div>
        )}

        {invitations.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>
              Ai {invitations.length} invitați{invitations.length === 1 ? "e" : "i"} în echipă
            </h2>
            <p style={{ color: "var(--fg-3)", fontSize: 14 }}>
              {invitations.map((inv) => inv.teamName).join(", ")}.{" "}
              <Link href="/cont/echipe" style={{ color: "var(--blg-purple-300)" }}>
                Vezi și răspunde →
              </Link>
            </p>
          </section>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
          <section className="ls-section">
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Statistici</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Puncte BLG</span>
                <strong>{totalPoints}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Turnee participat</span>
                <strong>{myRegs.filter((r) => r.status === "approved").length}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Victorii</span>
                <strong>{prizes.length}</strong>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <Link href="/clasament" style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>
                Vezi clasamentul complet →
              </Link>
            </div>
          </section>

          <section className="ls-section">
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Echipele mele</h2>
            {allTeams.length === 0 ? (
              <p style={{ color: "var(--fg-3)", fontSize: 14 }}>Nu faci parte din nicio echipă.</p>
            ) : (
              allTeams.map((t) => (
                <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                  <span>{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                  <span style={{ color: "var(--fg-3)", fontSize: 13 }}>{t.role === "captain" ? "căpitan" : "jucător"}</span>
                </div>
              ))
            )}
            <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
              <Link href="/cont/echipe" style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>
                Gestionează echipele →
              </Link>
            </div>
          </section>
        </div>

        <section className="ls-section" style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>Turneele mele</h2>
          {myRegs.length === 0 ? (
            <p style={{ color: "var(--fg-3)", fontSize: 14 }}>
              Nu ai participat la niciun turneu.{" "}
              <Link href="/turnee" style={{ color: "var(--blg-purple-300)" }}>
                Vezi turneele active →
              </Link>
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {myRegs.map((r) => (
                <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                  <div>
                    <Link href={`/turnee/${r.tournamentSlug}`} style={{ color: "inherit", textDecoration: "none" }}>
                      {r.tournamentName}
                    </Link>
                    {r.mode === "team" && r.teamName && (
                      <span style={{ color: "var(--fg-3)", fontSize: 13, marginLeft: 8 }}>({r.teamName})</span>
                    )}
                  </div>
                  <span style={{
                    fontSize: 12, fontWeight: 600, padding: "2px 8px", borderRadius: 4,
                    background: r.status === "approved" ? "rgba(52,211,153,0.15)" : r.status === "rejected" ? "rgba(255,107,107,0.15)" : "rgba(255,255,255,0.08)",
                    color: r.status === "approved" ? "#34d399" : r.status === "rejected" ? "#ff6b6b" : "var(--fg-3)",
                  }}>
                    {r.status === "approved" ? "aprobat" : r.status === "rejected" ? "respins" : "în așteptare"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {prizes.length > 0 && (
          <section className="ls-section" style={{ marginTop: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Premii</h2>
            {prizes.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/turnee/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
                  {p.name}
                </Link>
                {p.prize && <span style={{ color: "var(--blg-purple-300)" }}>{p.prize}</span>}
              </div>
            ))}
          </section>
        )}

        <section className="ls-section" style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>Profil</h2>
          <p style={{ color: "var(--fg-3)", fontSize: 14, marginBottom: 16 }}>
            Email: <strong>{user.email}</strong>
            {player?.faceitNickname && (
              <> · FACEIT: <strong>{player.faceitNickname}</strong></>
            )}
          </p>
          <form action={signOutAction}>
            <button type="submit" className="reg-btn-ghost" style={{ fontSize: 13 }}>
              Deconectează-te
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
