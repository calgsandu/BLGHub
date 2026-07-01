import Link from "next/link";
import { Bell, Crown, ExternalLink, Swords, Trophy, Users } from "lucide-react";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import {
  getPlayerByUserId, getMyRegistrations, getMyTotalPoints,
  getMyPrizeTournaments, getMyTeams, getTeamMemberships, getPendingInvitations,
  getRecentTournaments,
} from "../lib/db/queries/account";
import { LogoutButton } from "../components/LogoutButton";
import { BlgAvatar } from "../components/BlgAvatar";
import { toClientAvatarConfig } from "../lib/avatar";
import { AccountTabs } from "./AccountTabs";
import { ProfileForm } from "./ProfileForm";
import { SecurityForm } from "./SecurityForm";
import { NotificationsPanel, type NotificationItem } from "./NotificationsPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu - BLG Hub" };

const STATUS_LABEL = { approved: "aprobat", rejected: "respins", pending: "în așteptare" } as const;
const ACTIVITY_WINDOW_DAYS = 30;

function formatShortDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ro-RO", { day: "2-digit", month: "short" });
}

export default async function ContPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const player = await getPlayerByUserId(user.id);

  const [myRegs, myTeams, memberships, invitations, totalPoints, prizes, recentTournaments] = player
    ? await Promise.all([
        getMyRegistrations(user.id),
        getMyTeams(player.id),
        getTeamMemberships(player.id),
        getPendingInvitations(player.id),
        getMyTotalPoints(player.id),
        getMyPrizeTournaments(player.id),
        getRecentTournaments(ACTIVITY_WINDOW_DAYS),
      ])
    : [[], [], [], [], 0, [], []] as const;

  const allTeams = [...myTeams, ...memberships];
  const approvedCount = myRegs.filter((r) => r.status === "approved").length;
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);
  const notifSeenAt = player?.notificationsSeenAt ?? null;

  const notifications: NotificationItem[] = [
    ...invitations.map((inv): NotificationItem => ({
      id: `invite-${inv.teamId}`,
      title: "Invitație în echipă",
      detail: `${inv.teamName} te-a invitat să te alături.`,
      href: "/cont/echipe",
      at: "",
      unread: true,
    })),
    ...myRegs
      .filter((r) => r.status !== "pending" && r.reviewedAt)
      .map((r): NotificationItem => ({
        id: `registration-${r.id}`,
        title: r.status === "approved" ? "Înscriere aprobată" : "Înscriere respinsă",
        detail: r.tournamentName,
        href: `/turnee/${r.tournamentSlug}`,
        at: formatShortDate(r.reviewedAt!),
        unread: !notifSeenAt || r.reviewedAt! > notifSeenAt,
      })),
    ...recentTournaments.map((t): NotificationItem => ({
      id: `tournament-${t.id}`,
      title: "Turneu nou",
      detail: t.name,
      href: `/turnee/${t.slug}`,
      at: formatShortDate(t.createdAt),
      unread: !notifSeenAt || t.createdAt > notifSeenAt,
    })),
  ];
  const unreadCount = notifications.filter((n) => n.unread).length;
  const displayName = player?.name || user.name || user.email;
  const handle = player?.faceitNickname ? `FACEIT ${player.faceitNickname}` : user.email;

  return (
    <>
      <section className="account-hero">
        <div className="account-hero-copy">
          <h1>{displayName}</h1>
          <p>
            Controlează profilul, echipele, înscrierile și avatarul tău BLG
            dintr-un singur cockpit.
          </p>
        </div>
        <div className="account-hero-actions" aria-label="Acțiuni cont">
          <Link href="/cont/echipe" className="account-action">
            <Users size={16} aria-hidden />
            Echipe
          </Link>
          <Link href="/turnee" className="account-action account-action-primary">
            <Swords size={16} aria-hidden />
            Turnee
          </Link>
        </div>
      </section>

      <div className="acc">
        <AccountTabs
          unreadCount={unreadCount}
          prezentare={
            <div className="account-layout">
              <aside className="account-editor" aria-label="Identitate jucător">
                <section className="acc-card account-identity-card">
                  <div className="account-avatar-stage">
                    <BlgAvatar config={avatarConfig} label="Avatarul tău BLG" />
                  </div>
                  <Link href="/cont/avatar" className="acc-cardlink account-avatar-edit">
                    Editează avatarul
                    <ExternalLink size={13} aria-hidden />
                  </Link>
                </section>

                <section className="acc-card account-stats-card">
                  <div className="account-card-head">
                    <div>
                      <h2 className="acc-card-title">Rezumat competițional</h2>
                    </div>
                    <Link href="/clasament" className="acc-cardlink">Clasament</Link>
                  </div>
                  <div className="acc-kpis">
                    <div className="acc-kpi">
                      <img src="/account/icon-points.svg" alt="" className="acc-kpi-icon" />
                      <span className="acc-kpi-num">{totalPoints}</span>
                      <span className="acc-kpi-label">Puncte BLG</span>
                    </div>
                    <div className="acc-kpi">
                      <img src="/account/icon-tournaments.svg" alt="" className="acc-kpi-icon" />
                      <span className="acc-kpi-num">{approvedCount}</span>
                      <span className="acc-kpi-label">Turnee</span>
                    </div>
                    <div className="acc-kpi">
                      <img src="/account/icon-wins.svg" alt="" className="acc-kpi-icon" />
                      <span className="acc-kpi-num">{prizes.length}</span>
                      <span className="acc-kpi-label">Victorii</span>
                    </div>
                  </div>
                </section>
              </aside>

              <div className="account-details">
                <section className="acc-card account-profile-card">
                  <div className="account-card-head">
                    <div>
                      <h2 className="acc-card-title">{displayName}</h2>
                    </div>
                    {unreadCount > 0 && (
                      <span className="account-alert-pill">
                        <Bell size={13} aria-hidden />
                        {unreadCount} noi
                      </span>
                    )}
                  </div>
                  <div className="account-profile-meta">
                    <span>{handle}</span>
                    <span>{approvedCount} turnee aprobate</span>
                    <span>{allTeams.length} echipe</span>
                  </div>
                  <div className="account-profile-actions">
                    {isAdminEmail(user.email) && (
                      <Link href="/admin" className="reg-btn-ghost acc-btn-sm">
                        <Crown size={14} aria-hidden />
                        Admin
                      </Link>
                    )}
                    <LogoutButton className="reg-btn-ghost acc-btn-sm" />
                  </div>
                </section>

                {invitations.length > 0 && (
                  <section className="acc-card acc-invite">
                    <div className="account-card-head">
                      <div>
                        <h2 className="acc-card-title">Invitații în echipă</h2>
                      </div>
                      <span className="account-alert-pill">{invitations.length}</span>
                    </div>
                    <p className="acc-empty">
                      {invitations.map((inv) => inv.teamName).join(", ")} te-{invitations.length === 1 ? "a" : "au"} invitat.
                    </p>
                    <Link href="/cont/echipe" className="acc-cardlink">Vezi și răspunde</Link>
                  </section>
                )}

                <section className="acc-card">
                  <div className="account-card-head">
                    <div>
                      <h2 className="acc-card-title">Echipele mele</h2>
                    </div>
                    <Users size={18} aria-hidden />
                  </div>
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
                  <Link href="/cont/echipe" className="acc-cardlink">Gestionează echipele</Link>
                </section>

                <section className="acc-card">
                  <div className="account-card-head">
                    <div>
                      <h2 className="acc-card-title">Turneele mele</h2>
                    </div>
                    <Trophy size={18} aria-hidden />
                  </div>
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
                    <div className="account-card-head">
                      <div>
                        <h2 className="acc-card-title">Premii</h2>
                      </div>
                      <Trophy size={18} aria-hidden />
                    </div>
                    {prizes.map((p) => (
                      <div key={p.id} className="acc-row">
                        <Link href={`/turnee/${p.slug}`} className="acc-link acc-row-main">{p.name}</Link>
                        {p.prize && <span style={{ color: "var(--blg-purple-300)" }}>{p.prize}</span>}
                      </div>
                    ))}
                  </section>
                )}
              </div>
            </div>
          }
          profil={
            <ProfileForm
              email={user.email}
              name={player?.name ?? ""}
              phone={player?.phone ?? null}
              discord={player?.discord ?? null}
            />
          }
          securitate={<SecurityForm />}
          notificari={<NotificationsPanel items={notifications} unreadCount={unreadCount} />}
        />
      </div>
    </>
  );
}
