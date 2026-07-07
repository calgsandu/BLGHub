import Link from "next/link";
import { Crown, Plus, Swords, Trophy, Users } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId, getMyTeams, getTeamMemberships, getPendingInvitations } from "../../lib/db/queries/account";
import { getTeamCardStats, getTeamMembersDetailed } from "../../lib/db/queries/teams";
import { TeamBadge } from "../../components/TeamBadge";
import { BlgAvatar } from "../../components/BlgAvatar";
import { acceptInvite, declineInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipele mele - BLG Hub", robots: { index: false } };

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
  const allTeams = [
    ...myTeams.map((t) => ({ ...t, captain: true })),
    ...memberships.map((t) => ({ ...t, captain: false })),
  ];
  const stats = await getTeamCardStats(allTeams.map((t) => t.id));
  const rosters = new Map(
    await Promise.all(
      allTeams.map(async (t) => [t.id, await getTeamMembersDetailed(t.id)] as const),
    ),
  );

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
                <span className="acc-row-main" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                  <TeamBadge name={inv.teamName} size={28} />
                  {inv.teamName}
                </span>
                <div className="acc-actions">
                  <form action={acceptInvite.bind(null, inv.teamId)}>
                    <button type="submit" className="acc-btn acc-btn-sm">Acceptă</button>
                  </form>
                  <form action={declineInvite.bind(null, inv.teamId)}>
                    <button type="submit" className="acc-btn-ghost acc-btn-sm">Refuză</button>
                  </form>
                </div>
              </div>
            ))}
          </section>
        )}

        {allTeams.length === 0 && invitations.length === 0 ? (
          <section className="acc-card">
            <div className="acc-empty-box">
              <p className="acc-empty">Nu faci parte din nicio echipă. Creează prima ta echipă.</p>
              <Link href="/cont/echipe/new" className="acc-btn acc-btn-sm"><Plus size={14} aria-hidden /> Echipă nouă</Link>
            </div>
          </section>
        ) : (
          <div className="team-grid">
            {allTeams.map((t) => {
              const s = stats.get(t.id);
              const roster = rosters.get(t.id) ?? [];
              return (
                <Link key={t.id} href={`/cont/echipe/${t.id}`} className="team-card">
                  <div className="team-card-head">
                    <TeamBadge name={t.name} tag={t.tag} logoUrl={t.logoUrl} size={52} />
                    <div className="team-card-id">
                      <b>{t.name}</b>
                      <span className="team-card-meta">
                        {t.tag && <span className="team-tag">[{t.tag}]</span>}
                        {t.captain && <span className="team-role"><Crown size={11} aria-hidden /> căpitan</span>}
                      </span>
                    </div>
                  </div>

                  <div className="team-card-avatars" aria-label="Membri">
                    {roster.slice(0, 5).map((m) => (
                      <span key={m.id} className="team-card-avatar" title={m.gamertag ?? m.name}>
                        <BlgAvatar config={m.avatarConfig} label="" />
                      </span>
                    ))}
                    {roster.length > 5 && <span className="team-card-more">+{roster.length - 5}</span>}
                  </div>

                  <div className="team-card-stats">
                    <span><Users size={13} aria-hidden /> {s?.members ?? 0}</span>
                    <span><Swords size={13} aria-hidden /> {s?.avgElo ?? "—"} elo</span>
                    <span><Trophy size={13} aria-hidden /> {s?.wins ?? 0}/{s?.tournaments ?? 0} turnee</span>
                  </div>
                </Link>
              );
            })}
            <Link href="/cont/echipe/new" className="team-card team-card-new">
              <Plus size={22} aria-hidden />
              <span>Echipă nouă</span>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
