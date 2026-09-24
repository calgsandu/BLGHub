import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  Pencil,
  Radio,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { getCurrentUser } from "../lib/auth/session";
import {
  getPlayerByUserId,
  getMyRegistrations,
  getMyTotalPoints,
  getMyPrizeTournaments,
  getMyTeams,
  getTeamMemberships,
  getPendingInvitations,
  getRecentTournaments,
} from "../lib/db/queries/account";
import { getTeamCardStats } from "../lib/db/queries/teams";
import { getPlayerMatchStats } from "../lib/db/queries/players";
import { BlgAvatar } from "../components/BlgAvatar";
import { CountUp } from "../components/CountUp";
import { RateRing, WinLossStrip } from "../components/StatViz";
import { TeamBadge } from "../components/TeamBadge";
import { toClientAvatarConfig } from "../lib/avatar";
import { isCheckinOpen } from "../lib/tournament/checkin";
import { FaceitStatsCard } from "./FaceitStatsCard";
import { NotificationsPanel, type NotificationItem } from "./NotificationsPanel";
import { roFormat } from "../lib/datetime";
import { redirect } from "next/navigation";
import { safeNext } from "../lib/auth/next";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu", robots: { index: false } };

const STATE_CHIP: Record<string, { label: string; tone: string }> = {
  draft: { label: "Roster incomplet", tone: "muted" },
  complete: { label: "Gata de trimis", tone: "warn" },
  pending: { label: "ÎN REVIEW", tone: "warn" },
  approved: { label: "Aprobat", tone: "ok" },
  rejected: { label: "Respins", tone: "err" },
  waitlisted: { label: "Listă de așteptare", tone: "warn" },
  checked_in: { label: "CHECK-IN ✓", tone: "ok" },
  no_show: { label: "NO-SHOW", tone: "err" },
};
const ACTIVITY_WINDOW_DAYS = 30;

function formatShortDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return roFormat(date, { day: "2-digit", month: "short" });
}

function connectionMessage(provider: string, status: string): { text: string; tone: string } | undefined {
  const messages: Record<string, { text: string; tone: string }> = {
    conectat: { text: `${provider} conectat cu succes.`, tone: "ok" },
    esec: { text: `Conectarea ${provider} a eșuat. Încearcă din nou.`, tone: "err" },
    callback: { text: `${provider} nu a trimis codul OAuth înapoi.`, tone: "err" },
    state: { text: `${provider} OAuth a pierdut sesiunea temporară. Reîncearcă din același browser.`, tone: "err" },
    token: { text: `${provider} a refuzat schimbul de token. Verifică secretul și redirect URI.`, tone: "err" },
    userinfo: { text: `${provider} nu a returnat profilul utilizatorului. Verifică scope-urile OAuth.`, tone: "err" },
    profil: { text: "Profilul BLG nu există pentru acest cont. Reautentifică-te și încearcă din nou.", tone: "err" },
    duplicat: { text: `Acest cont ${provider} e deja legat de alt profil.`, tone: "err" },
    neconfigurat: { text: `${provider} OAuth nu e configurat pe server.`, tone: "err" },
  };
  return messages[status];
}

export default async function ContPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string; faceit?: string; next?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { discord: discordStatus, faceit: faceitStatus, next } = await searchParams;
  // Google se întoarce pe /cont (doar aici proxy-ul schimbă tokenul OAuth pe sesiune);
  // de aici îl trimitem unde voia să ajungă, ex. înapoi la înscriere.
  if (next) redirect(safeNext(next));
  const connectionMessages = [
    discordStatus ? connectionMessage("Discord", discordStatus) : undefined,
    faceitStatus ? connectionMessage("FACEIT", faceitStatus) : undefined,
  ].filter((message): message is { text: string; tone: string } => Boolean(message));

  const player = await getPlayerByUserId(user.id);
  const [registrations, captainTeams, memberships, invitations, totalPoints, prizes, recentTournaments, matchStats] = player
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

  const teams = [
    ...captainTeams.map((team) => ({ ...team, captain: true })),
    ...memberships.map((team) => ({ ...team, captain: false })),
  ];
  const teamStats = await getTeamCardStats(teams.map((team) => team.id));
  const approvedCount = registrations.filter((registration) => registration.status === "approved").length;
  const avatarConfig = toClientAvatarConfig(player?.avatarConfig);
  const notificationsSeenAt = player?.notificationsSeenAt ?? null;
  const winRate = matchStats.played > 0 ? (matchStats.won / matchStats.played) * 100 : null;
  const now = new Date();

  const checkins = registrations.filter((registration) =>
    registration.state === "approved" && isCheckinOpen(
      {
        startsAt: registration.tournamentStartsAt,
        checkinOpensAt: registration.checkinOpensAt,
        checkinClosesAt: registration.checkinClosesAt,
      },
      now,
    ),
  );

  const notifications: NotificationItem[] = [
    ...invitations.map((invitation): NotificationItem => ({
      id: `invite-${invitation.teamId}`,
      title: "Invitație în echipă",
      detail: `${invitation.teamName} te-a invitat să te alături.`,
      href: "/cont/echipe",
      at: "",
      unread: true,
    })),
    ...registrations
      .filter((registration) => registration.status !== "pending" && registration.reviewedAt)
      .map((registration): NotificationItem => ({
        id: `registration-${registration.id}`,
        title: registration.status === "approved" ? "Înscriere aprobată" : "Înscriere respinsă",
        detail: registration.tournamentName,
        href: `/turnee/${registration.tournamentSlug}`,
        at: formatShortDate(registration.reviewedAt!),
        unread: !notificationsSeenAt || registration.reviewedAt! > notificationsSeenAt,
      })),
    ...recentTournaments.map((tournament): NotificationItem => ({
      id: `tournament-${tournament.id}`,
      title: "Turneu nou",
      detail: tournament.name,
      href: `/turnee/${tournament.slug}`,
      at: formatShortDate(tournament.createdAt),
      unread: !notificationsSeenAt || tournament.createdAt > notificationsSeenAt,
    })),
  ];

  const unreadCount = notifications.filter((notification) => notification.unread).length;
  const displayName = player?.gamertag || player?.name || user.name || user.email;
  const memberSince = player?.createdAt
    ? roFormat(player.createdAt, { month: "short", year: "numeric" })
    : null;
  const playerId = player ? `BLG-${String(player.id).padStart(4, "0")}` : "BLG-0000";
  const playerRegion = player?.country?.toUpperCase() || "BLG HUB";

  return (
    <div className="aw-page aw-overview">
      {(connectionMessages.length > 0 || checkins.length > 0 || invitations.length > 0) && (
        <section className="aw-action-rail" aria-label="Acțiuni importante">
          <div className="aw-action-rail-label">
            <Radio size={14} aria-hidden /> Live queue
          </div>
          <div className="aw-action-rail-items">
            {connectionMessages.map((message, index) => (
              <div key={`${message.text}-${index}`} className="aw-action-item" data-tone={message.tone}>
                <span className="aw-action-pulse" aria-hidden />
                <span>{message.text}</span>
              </div>
            ))}
            {checkins.map((registration) => (
              <Link
                key={registration.id}
                href={`/turnee/${registration.tournamentSlug}/inscriere`}
                className="aw-action-item"
                data-tone="warn"
              >
                <span className="aw-action-pulse" aria-hidden />
                <span><b>Check-in deschis</b>, {registration.tournamentName}</span>
                <ArrowUpRight size={15} aria-hidden />
              </Link>
            ))}
            {invitations.map((invitation) => (
              <Link key={invitation.teamId} href="/cont/echipe" className="aw-action-item" data-tone="info">
                <span className="aw-action-pulse" aria-hidden />
                <span><b>Invitație</b>, {invitation.teamName}</span>
                <ArrowUpRight size={15} aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="aw-player-hero" aria-labelledby="player-name">
        <div className="aw-player-portrait">
          <BlgAvatar config={avatarConfig} label="Avatarul tău" />
          <span className="aw-player-scan" aria-hidden />
          <Link href="/cont/avatar" className="aw-avatar-action" aria-label="Editează avatarul">
            <Pencil size={14} aria-hidden /> Editează
          </Link>
        </div>

        <div className="aw-player-copy">
          <h1 id="player-name">{displayName}</h1>
          <div className="aw-player-status">
            {player?.faceitSkillLevel != null && (
              <span className={`lvl-badge lvl-${player.faceitSkillLevel}`}>LVL {player.faceitSkillLevel}</span>
            )}
            {player?.faceitElo != null && <span>{player.faceitElo} ELO</span>}
            {player?.country && <span>{player.country.toUpperCase()}</span>}
            <span data-online={Boolean(player?.discord)}>
              Discord {player?.discord ? "online" : "neconectat"}
            </span>
          </div>
          <div className="aw-player-form">
            <span>Formă recentă</span>
            {matchStats.form.length > 0 ? <WinLossStrip form={matchStats.form} /> : <b>Fără meciuri</b>}
          </div>
        </div>

        <aside className="aw-player-pass" aria-label="Identificare jucător">
          <span className="aw-pass-code">{playerId}</span>
          <span className="aw-pass-bars" aria-hidden />
          <span>{memberSince ? `Membru din ${memberSince}` : "Profil activ"}</span>
          <Link href="/cont/setari">Date profil <ArrowUpRight size={13} aria-hidden /></Link>
        </aside>
      </section>

      <section className="aw-scoreboard" aria-label="Statistici competitive">
        <div className="aw-score-lead">
          <span>Scor BLG</span>
          <b><CountUp value={totalPoints} /></b>
          <small>puncte acumulate</small>
        </div>
        <div className="aw-score-metrics">
          <div><b><CountUp value={approvedCount} /></b><span>Turnee</span></div>
          <div><b><CountUp value={prizes.length} /></b><span>Trofee</span></div>
          <div><b><CountUp value={matchStats.played} /></b><span>Meciuri</span></div>
        </div>
        <div className="aw-score-rate">
          {winRate != null ? <RateRing pct={winRate} label="Win rate" size={86} /> : <span>Win rate<br /><b>—</b></span>}
        </div>
      </section>

      <div className="aw-command-grid">
        <div className="aw-command-main">
          <section className="aw-panel aw-panel-tournaments" aria-labelledby="overview-tournaments">
            <header className="aw-panel-head">
              <div><span>01 / Campaigns</span><h2 id="overview-tournaments">Turneele mele</h2></div>
              <span className="aw-panel-count">{registrations.length.toString().padStart(2, "0")}</span>
            </header>
            {registrations.length === 0 ? (
              <div className="aw-empty-state">
                <Trophy size={26} aria-hidden />
                <p>Nu ai intrat încă într-o competiție.</p>
                <Link href="/turnee" className="aw-primary-action">Intră în arenă <ArrowUpRight size={15} aria-hidden /></Link>
              </div>
            ) : (
              <div className="aw-row-list">
                {registrations.map((registration) => {
                  const state = STATE_CHIP[registration.state] ?? STATE_CHIP.pending;
                  return (
                    <Link
                      key={registration.id}
                      href={`/turnee/${registration.tournamentSlug}/inscriere`}
                      className="aw-list-row"
                    >
                      <span className="aw-list-index">{String(registration.id).padStart(2, "0")}</span>
                      <span className="aw-list-main">
                        <b>{registration.tournamentName}</b>
                        <small>{registration.mode === "team" && registration.teamName ? registration.teamName : "Solo registration"}</small>
                      </span>
                      <span className="aw-state" data-tone={state.tone}>
                        {state.label}{registration.state === "waitlisted" && registration.waitlistPosition != null ? ` #${registration.waitlistPosition}` : ""}
                      </span>
                      <ArrowUpRight size={15} aria-hidden />
                    </Link>
                  );
                })}
                <Link href="/turnee" className="aw-panel-link">Vezi toate turneele <ArrowUpRight size={14} aria-hidden /></Link>
              </div>
            )}
          </section>

          <section className="aw-panel aw-panel-teams" aria-labelledby="overview-teams">
            <header className="aw-panel-head">
              <div><span>02 / Squads</span><h2 id="overview-teams">Echipe active</h2></div>
              <Users size={20} aria-hidden />
            </header>
            {teams.length === 0 ? (
              <div className="aw-empty-state aw-empty-inline">
                <p>Nicio echipă în roster.</p>
                <Link href="/cont/echipe/new" className="aw-primary-action">Creează echipa <ArrowUpRight size={15} aria-hidden /></Link>
              </div>
            ) : (
              <div className="aw-team-strip">
                {teams.slice(0, 3).map((team) => {
                  const stats = teamStats.get(team.id);
                  return (
                    <Link key={team.id} href={`/cont/echipe/${team.id}`} className="aw-team-tile">
                      <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={42} />
                      <span><b>{team.name}</b><small>{team.captain ? "Căpitan" : "Jucător"}, {stats?.members ?? 0} membri</small></span>
                      <em>{stats?.avgElo ?? "—"}<small>ELO</small></em>
                    </Link>
                  );
                })}
                <Link href="/cont/echipe" className="aw-panel-link">Deschide hangarul de echipe <ArrowUpRight size={14} aria-hidden /></Link>
              </div>
            )}
          </section>

          {prizes.length > 0 && (
            <section className="aw-panel aw-trophy-strip" aria-label="Trofee">
              <div className="aw-trophy-label"><Swords size={17} aria-hidden /> Trofee</div>
              {prizes.map((prize) => (
                <Link key={prize.id} href={`/turnee/${prize.slug}`}>
                  <span>{prize.name}</span><b>{prize.prize || "Câștigător"}</b>
                </Link>
              ))}
            </section>
          )}
        </div>

        <aside className="aw-command-side">
          <section className="aw-panel aw-activity-panel" aria-labelledby="overview-activity">
            <header className="aw-panel-head">
              <div><span>03 / Signal</span><h2 id="overview-activity">Activitate</h2></div>
              {unreadCount > 0 ? <b className="aw-unread-count">{unreadCount}</b> : <BellRing size={18} aria-hidden />}
            </header>
            <NotificationsPanel items={notifications} unreadCount={unreadCount} />
          </section>

          <section className="aw-panel aw-faceit-panel" aria-label="Statistici CS2">
            {player?.faceitId ? (
              <FaceitStatsCard
                faceitId={player.faceitId}
                elo={player.faceitElo ?? null}
                level={player.faceitSkillLevel ?? null}
                showLinkCta={false}
              />
            ) : (
              <div className="aw-faceit-empty">
                <span>04 / FACEIT signal</span>
                <h2>Statistici CS2</h2>
                <p>Conectează FACEIT pentru ELO, win rate și K/D.</p>
                <Link href="/cont/setari#conexiuni" className="aw-panel-link">
                  Conectează contul <ArrowUpRight size={14} aria-hidden />
                </Link>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
