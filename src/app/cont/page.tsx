import Link from "next/link";
import { redirect } from "next/navigation";
import { Crown, Pencil, Trophy, Users } from "lucide-react";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import { syncDiscordUsername } from "./actions";
import { ConnectionsCard } from "./ConnectionsCard";
import { FaceitStatsCard } from "./FaceitStatsCard";
import { CountUp } from "../components/CountUp";
import { isCheckinOpen } from "../lib/tournament/checkin";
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
export const metadata = { title: "Contul meu - BLG Hub", robots: { index: false } };

const STATUS_LABEL = { approved: "aprobat", rejected: "respins", pending: "în așteptare" } as const;
const ACTIVITY_WINDOW_DAYS = 30;

function formatShortDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ro-RO", { day: "2-digit", month: "short" });
}

export default async function ContPage({
  searchParams,
}: {
  searchParams: Promise<{ linked?: string; tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const { linked, tab } = await searchParams;
  if (linked === "discord") {
    await syncDiscordUsername();
    redirect("/cont?tab=conturi");
  }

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
  const inviteNames = invitations.map((inv) => inv.teamName).join(", ");

  return (
    <div className="acc">
      <section className="acc-id-band" aria-label="Identitate cont">
        <div className="acc-id-avatar">
          <div className="acc-id-avatar-frame">
            <BlgAvatar config={avatarConfig} label="Avatarul tău" />
          </div>
          <Link href="/cont/avatar" className="acc-id-avatar-edit" aria-label="Editează avatarul" title="Editează avatarul">
            <Pencil size={14} aria-hidden />
          </Link>
        </div>
        <div className="acc-id-info">
          <h1>{displayName}</h1>
          <div className="acc-id-meta">
            <span>{handle}</span>
            {player?.faceitSkillLevel != null && (
              <span className={`lvl-badge lvl-${player.faceitSkillLevel}`}>LVL {player.faceitSkillLevel}</span>
            )}
          </div>
        </div>
        <div className="acc-id-stats" aria-label="Statistici jucător">
          <div className="acc-id-stat"><b><CountUp value={totalPoints} /></b><span>Puncte BLG</span></div>
          <div className="acc-id-stat"><b><CountUp value={approvedCount} /></b><span>Turnee</span></div>
          <div className="acc-id-stat"><b><CountUp value={prizes.length} /></b><span>Victorii</span></div>
        </div>
        <div className="acc-id-actions">
          {isAdminEmail(user.email) && (
            <Link href="/admin" className="acc-btn-ghost acc-btn-sm">
              <Crown size={14} aria-hidden />
              Admin
            </Link>
          )}
          <LogoutButton className="acc-btn-ghost acc-btn-sm" />
        </div>
      </section>

      <AccountTabs
        unreadCount={unreadCount}
        initialTab={tab}
        prezentare={
          <>
            {myRegs
              .filter((r) => r.state === "approved" && isCheckinOpen(
                { startsAt: r.tournamentStartsAt, checkinOpensAt: r.checkinOpensAt, checkinClosesAt: r.checkinClosesAt },
                new Date(),
              ))
              .map((r) => (
                <div key={`checkin-${r.id}`} className="acc-alert" role="status">
                  <p>Check-in deschis pentru <strong>{r.tournamentName}</strong> — confirmă prezența.</p>
                  <Link href={`/turnee/${r.tournamentSlug}/inscriere`} className="acc-btn acc-btn-sm">Check-in →</Link>
                </div>
              ))}
            {invitations.length > 0 && (
              <div className="acc-alert" role="status">
                <p><strong>{inviteNames}</strong> te-{invitations.length === 1 ? "a" : "au"} invitat în echipă.</p>
                <Link href="/cont/echipe" className="acc-btn acc-btn-sm">Răspunde</Link>
              </div>
            )}
            <div className="acc-panel-grid">
              <div className="acc-col">
                <section className="acc-card">
                  <div className="acc-card-head">
                    <h2 className="acc-card-title">Turneele mele</h2>
                    {myRegs.length > 0
                      ? <span className="acc-card-count">{myRegs.length}</span>
                      : <Trophy size={18} aria-hidden />}
                  </div>
                  {myRegs.length === 0 ? (
                    <div className="acc-empty-box">
                      <p className="acc-empty">Nu ai participat la niciun turneu încă.</p>
                      <Link href="/turnee" className="acc-btn acc-btn-sm">Vezi turneele active</Link>
                    </div>
                  ) : (
                    <>
                      {myRegs.map((r) => (
                        <div key={r.id} className="acc-row">
                          <span className="acc-row-main">
                            <Link href={`/turnee/${r.tournamentSlug}`} className="acc-link">{r.tournamentName}</Link>
                            {r.mode === "team" && r.teamName && <span className="acc-sub"> · {r.teamName}</span>}
                          </span>
                          <span className="acc-badge" data-s={r.status}>{STATUS_LABEL[r.status]}</span>
                        </div>
                      ))}
                      <Link href="/turnee" className="acc-cardlink">Înscrie-te la alt turneu →</Link>
                    </>
                  )}
                </section>

                {prizes.length > 0 && (
                  <section className="acc-card">
                    <div className="acc-card-head">
                      <h2 className="acc-card-title">Premii</h2>
                      <span className="acc-card-count">{prizes.length}</span>
                    </div>
                    {prizes.map((p) => (
                      <div key={p.id} className="acc-row">
                        <Link href={`/turnee/${p.slug}`} className="acc-link acc-row-main">{p.name}</Link>
                        {p.prize && <span style={{ color: "var(--blg-mvp-gold)" }}>{p.prize}</span>}
                      </div>
                    ))}
                  </section>
                )}
              </div>

              <div className="acc-col">
                <section className="acc-card">
                  <div className="acc-card-head">
                    <h2 className="acc-card-title">Echipele mele</h2>
                    {allTeams.length > 0
                      ? <span className="acc-card-count">{allTeams.length}</span>
                      : <Users size={18} aria-hidden />}
                  </div>
                  {allTeams.length === 0 ? (
                    <div className="acc-empty-box">
                      <p className="acc-empty">Nu faci parte din nicio echipă încă.</p>
                      <Link href="/cont/echipe/new" className="acc-btn-ghost acc-btn-sm">Creează o echipă</Link>
                    </div>
                  ) : (
                    <>
                      {allTeams.map((t) => (
                        <div key={t.id} className="acc-row">
                          <span className="acc-row-main">{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                          <span className="acc-role">{t.role === "captain" ? "căpitan" : "jucător"}</span>
                        </div>
                      ))}
                      <Link href="/cont/echipe" className="acc-cardlink">Gestionează echipele →</Link>
                    </>
                  )}
                </section>
              </div>
            </div>
          </>
        }
        profil={
          <ProfileForm
            email={user.email}
            name={player?.name ?? ""}
            phone={player?.phone ?? null}
            discord={player?.discord ?? null}
          />
        }
        conturi={
          <div className="acc-panel-grid">
            <div className="acc-col">
              <ConnectionsCard
                discordUsername={player?.discord ?? null}
                faceit={
                  player?.faceitId && player.faceitNickname
                    ? { nickname: player.faceitNickname, elo: player.faceitElo, level: player.faceitSkillLevel }
                    : null
                }
              />
            </div>
            <div className="acc-col">
              <FaceitStatsCard
                faceitId={player?.faceitId ?? null}
                elo={player?.faceitElo ?? null}
                level={player?.faceitSkillLevel ?? null}
              />
            </div>
          </div>
        }
        securitate={<SecurityForm />}
        notificari={<NotificationsPanel items={notifications} unreadCount={unreadCount} />}
      />
    </div>
  );
}
