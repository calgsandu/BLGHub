import Link from "next/link";
import {
  ChevronDown, Crown, IdCard, LockKeyhole, Pencil, Swords, Trophy, Users,
} from "lucide-react";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import {
  getPlayerByUserId, getMyRegistrations, getMyTotalPoints,
  getMyPrizeTournaments, getMyTeams, getTeamMemberships, getPendingInvitations,
  getRecentTournaments,
} from "../lib/db/queries/account";
import { getTeamCardStats } from "../lib/db/queries/teams";
import { getPlayerMatchStats } from "../lib/db/queries/players";
import { LogoutButton } from "../components/LogoutButton";
import { BlgAvatar } from "../components/BlgAvatar";
import { CountUp } from "../components/CountUp";
import { RateRing, WinLossStrip } from "../components/StatViz";
import { TeamBadge } from "../components/TeamBadge";
import { toClientAvatarConfig } from "../lib/avatar";
import { isCheckinOpen } from "../lib/tournament/checkin";
import { ConnectionsCard } from "./ConnectionsCard";
import { FaceitStatsCard } from "./FaceitStatsCard";
import { ProfileForm } from "./ProfileForm";
import { SecurityForm } from "./SecurityForm";
import { NotificationsPanel, type NotificationItem } from "./NotificationsPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu - BLG Hub", robots: { index: false } };

const STATE_CHIP: Record<string, { label: string; tone: string }> = {
  draft: { label: "ROSTER INCOMPLET", tone: "muted" },
  complete: { label: "GATA DE TRIMIS", tone: "warn" },
  pending: { label: "ÎN REVIEW", tone: "warn" },
  approved: { label: "APROBAT", tone: "ok" },
  rejected: { label: "RESPINS", tone: "err" },
  waitlisted: { label: "LISTĂ AȘTEPTARE", tone: "warn" },
  checked_in: { label: "CHECK-IN ✓", tone: "ok" },
  no_show: { label: "NO-SHOW", tone: "err" },
};
const ACTIVITY_WINDOW_DAYS = 30;

function formatShortDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ro-RO", { day: "2-digit", month: "short" });
}

function connMsg(provider: string, status: string): { text: string; tone: string } | undefined {
  const map: Record<string, { text: string; tone: string }> = {
    conectat: { text: `${provider} conectat cu succes.`, tone: "ok" },
    esec: { text: `Conectarea ${provider} a eșuat. Încearcă din nou.`, tone: "err" },
    duplicat: { text: `Acest cont ${provider} e deja legat de alt profil.`, tone: "err" },
    neconfigurat: { text: `${provider} OAuth nu e configurat pe server.`, tone: "err" },
  };
  return map[status];
}

export default async function ContPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string; faceit?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează sesiune

  const { discord: discordStatus, faceit: faceitStatus } = await searchParams;
  const connMsgs = [
    discordStatus ? connMsg("Discord", discordStatus) : undefined,
    faceitStatus ? connMsg("FACEIT", faceitStatus) : undefined,
  ].filter((m): m is { text: string; tone: string } => !!m);

  const player = await getPlayerByUserId(user.id);

  const [myRegs, myTeams, memberships, invitations, totalPoints, prizes, recentTournaments, matchStats] = player
    ? await Promise.all([
        getMyRegistrations(user.id),
        getMyTeams(player.id),
        getTeamMemberships(player.id),
        getPendingInvitations(player.id),
        getMyTotalPoints(player.id),
        getMyPrizeTournaments(player.id),
        getRecentTournaments(ACTIVITY_WINDOW_DAYS),
        getPlayerMatchStats(player.id),
      ])
    : [[], [], [], [], 0, [], [], { played: 0, won: 0, form: [] as boolean[] }];

  const allTeams = [...myTeams.map((t) => ({ ...t, captain: true })), ...memberships.map((t) => ({ ...t, captain: false }))];
  const teamStats = await getTeamCardStats(allTeams.map((t) => t.id));
  const approvedCount = myRegs.filter((r) => r.status === "approved").length;
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);
  const notifSeenAt = player?.notificationsSeenAt ?? null;
  const winRate = matchStats.played > 0 ? (matchStats.won / matchStats.played) * 100 : null;
  const now = new Date();

  const checkinRegs = myRegs.filter((r) => r.state === "approved" && isCheckinOpen(
    { startsAt: r.tournamentStartsAt, checkinOpensAt: r.checkinOpensAt, checkinClosesAt: r.checkinClosesAt },
    now,
  ));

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
  const displayName = player?.gamertag || player?.name || user.name || user.email;
  const memberSince = player?.createdAt
    ? player.createdAt.toLocaleDateString("ro-RO", { month: "short", year: "numeric" })
    : null;
  const cardId = player ? `BLG-${String(player.id).padStart(4, "0")}` : "BLG-0000";

  return (
    <div className="ct">
      {/* Bara de comandă */}
      <header className="ct-topbar">
        <span className="ct-prompt" aria-hidden>PLAYER://<b>{displayName}</b></span>
        <span className="ct-topbar-actions">
          {isAdminEmail(user.email) && (
            <Link href="/admin" className="ct-btn-ghost"><Crown size={13} aria-hidden /> Admin</Link>
          )}
          <LogoutButton className="ct-btn-ghost" />
        </span>
      </header>

      {connMsgs.map((m, i) => (
        <div key={i} className="ct-alert" data-tone={m.tone === "ok" ? "info" : "warn"}>
          <span className="ct-alert-pulse" aria-hidden />
          {m.text}
        </div>
      ))}

      {/* Alerte critice deasupra oricărui modul */}
      {checkinRegs.map((r) => (
        <Link key={`ci-${r.id}`} href={`/turnee/${r.tournamentSlug}/inscriere`} className="ct-alert" data-tone="warn">
          <span className="ct-alert-pulse" aria-hidden />
          CHECK-IN DESCHIS: {r.tournamentName} — confirmă prezența
        </Link>
      ))}
      {invitations.map((inv) => (
        <Link key={`inv-${inv.teamId}`} href="/cont/echipe" className="ct-alert" data-tone="info">
          <span className="ct-alert-pulse" aria-hidden />
          {inv.teamName} te-a invitat în echipă — răspunde
        </Link>
      ))}

      {/* Cardul de identitate */}
      <section className="ct-idcard" aria-label="Card jucător">
        <div className="ct-idcard-scan">
          <div className="ct-idcard-avatar">
            <BlgAvatar config={avatarConfig} label="Avatarul tău" />
            <span className="ct-scanline" aria-hidden />
          </div>
          <Link href="/cont/avatar" className="ct-avatar-edit" aria-label="Editează avatarul">
            <Pencil size={13} aria-hidden /> AVATAR
          </Link>
        </div>

        <div className="ct-idcard-main">
          <span className="ct-idcard-label">JUCĂTOR ÎNREGISTRAT</span>
          <h1 className="ct-idcard-name">{displayName}</h1>
          <div className="ct-idcard-chips">
            {player?.faceitSkillLevel != null && (
              <span className={`lvl-badge lvl-${player.faceitSkillLevel}`}>LVL {player.faceitSkillLevel}</span>
            )}
            {player?.faceitElo != null && <span className="ct-chip">{player.faceitElo} ELO</span>}
            {player?.country && <span className="ct-chip">{player.country.toUpperCase()}</span>}
            {player?.discord && <span className="ct-chip" data-on>DISCORD ✓</span>}
          </div>
          {matchStats.form.length > 0 && <WinLossStrip form={matchStats.form} />}
        </div>

        <div className="ct-idcard-side">
          <span className="ct-barcode" aria-hidden />
          <span className="ct-idcard-serial">{cardId}</span>
          {memberSince && <span className="ct-idcard-since">MEMBRU DIN {memberSince.toUpperCase()}</span>}
        </div>
      </section>

      {/* Statistici de campanie */}
      <section className="ct-statrow" aria-label="Statistici">
        <div className="ct-stat"><b><CountUp value={totalPoints} /></b><span>PUNCTE BLG</span></div>
        <div className="ct-stat"><b><CountUp value={approvedCount} /></b><span>TURNEE</span></div>
        <div className="ct-stat"><b><CountUp value={prizes.length} /></b><span>TROFEE</span></div>
        <div className="ct-stat"><b><CountUp value={matchStats.played} /></b><span>MECIURI</span></div>
        {winRate != null && (
          <div className="ct-stat-ring"><RateRing pct={winRate} label="WIN RATE" size={72} /></div>
        )}
      </section>

      <div className="ct-deck">
        {/* Turneele mele */}
        <section className="ct-module" aria-labelledby="m-turnee">
          <h2 className="ct-module-head" id="m-turnee">
            <Trophy size={14} aria-hidden /> TURNEELE MELE
            {myRegs.length > 0 && <span className="ct-count">{myRegs.length}</span>}
          </h2>
          {myRegs.length === 0 ? (
            <div className="ct-empty">
              <p>Nicio înscriere încă. Prima ta competiție te așteaptă.</p>
              <Link href="/turnee" className="ct-btn">INTRĂ ÎN ARENĂ →</Link>
            </div>
          ) : (
            <>
              {myRegs.map((r) => {
                const chip = STATE_CHIP[r.state] ?? STATE_CHIP.pending;
                return (
                  <Link key={r.id} href={`/turnee/${r.tournamentSlug}/inscriere`} className="ct-row">
                    <span className="ct-row-main">
                      <b>{r.tournamentName}</b>
                      {r.mode === "team" && r.teamName && <span className="ct-row-sub">{r.teamName}</span>}
                    </span>
                    <span className="ct-state" data-tone={chip.tone}>
                      {chip.label}
                      {r.state === "waitlisted" && r.waitlistPosition != null && ` #${r.waitlistPosition}`}
                    </span>
                  </Link>
                );
              })}
              <Link href="/turnee" className="ct-more">+ înscrie-te la alt turneu</Link>
            </>
          )}
        </section>

        {/* Echipele mele */}
        <section className="ct-module" aria-labelledby="m-echipe">
          <h2 className="ct-module-head" id="m-echipe">
            <Users size={14} aria-hidden /> ECHIPELE MELE
            {allTeams.length > 0 && <span className="ct-count">{allTeams.length}</span>}
          </h2>
          {allTeams.length === 0 ? (
            <div className="ct-empty">
              <p>Nicio echipă. Adună-ți oamenii.</p>
              <Link href="/cont/echipe/new" className="ct-btn">CREEAZĂ ECHIPA →</Link>
            </div>
          ) : (
            <>
              {allTeams.map((t) => {
                const s = teamStats.get(t.id);
                return (
                  <Link key={t.id} href={`/cont/echipe/${t.id}`} className="ct-row">
                    <span className="ct-row-main" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <TeamBadge name={t.name} tag={t.tag} logoUrl={t.logoUrl} size={30} />
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <b>{t.name}</b>
                        <span className="ct-row-sub">
                          {t.captain ? "căpitan" : "jucător"} · {s?.members ?? 0} membri
                          {s?.avgElo != null && ` · ${s.avgElo} elo`}
                        </span>
                      </span>
                    </span>
                    {s != null && s.wins > 0 && <span className="ct-state" data-tone="ok">{s.wins} 🏆</span>}
                  </Link>
                );
              })}
              <Link href="/cont/echipe" className="ct-more">+ gestionează echipele</Link>
            </>
          )}
        </section>

        {/* Trofee */}
        {prizes.length > 0 && (
          <section className="ct-module" aria-labelledby="m-trofee">
            <h2 className="ct-module-head" id="m-trofee"><Swords size={14} aria-hidden /> TROFEE</h2>
            {prizes.map((p) => (
              <Link key={p.id} href={`/turnee/${p.slug}`} className="ct-row">
                <span className="ct-row-main"><b>{p.name}</b></span>
                {p.prize && <span className="ct-state" data-tone="gold">{p.prize}</span>}
              </Link>
            ))}
          </section>
        )}

        {/* Feed */}
        <section className="ct-module" aria-labelledby="m-feed">
          <NotificationsPanel items={notifications} unreadCount={unreadCount} />
        </section>

        {/* Conturi conectate + stats CS2 */}
        <section className="ct-module" id="conectari" aria-labelledby="m-conturi">
          <ConnectionsCard
            discordUsername={player?.discord ?? null}
            faceit={
              player?.faceitId && player.faceitNickname
                ? { nickname: player.faceitNickname, elo: player.faceitElo, level: player.faceitSkillLevel }
                : null
            }
          />
        </section>

        <section className="ct-module" aria-label="Statistici CS2">
          <FaceitStatsCard
            faceitId={player?.faceitId ?? null}
            elo={player?.faceitElo ?? null}
            level={player?.faceitSkillLevel ?? null}
          />
        </section>
      </div>

      {/* Sertare: profil + securitate */}
      <div className="ct-drawers">
        <details className="ct-drawer">
          <summary><IdCard size={14} aria-hidden /> EDITEAZĂ PROFILUL <ChevronDown size={14} className="ct-drawer-chev" aria-hidden /></summary>
          <div className="ct-drawer-body">
            <ProfileForm
              email={user.email}
              name={player?.name ?? ""}
              phone={player?.phone ?? null}
              discord={player?.discord ?? null}
            />
          </div>
        </details>
        <details className="ct-drawer">
          <summary><LockKeyhole size={14} aria-hidden /> SECURITATE <ChevronDown size={14} className="ct-drawer-chev" aria-hidden /></summary>
          <div className="ct-drawer-body">
            <SecurityForm />
          </div>
        </details>
      </div>
    </div>
  );
}
