import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Trophy } from "../components/Icons";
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
import { WinLossStrip } from "../components/StatViz";
import { PosterFeature, type PosterStat } from "../components/PosterHero";
import { AccountHero } from "./AccountHero";
import { TeamBadge } from "../components/TeamBadge";
import { toClientAvatarConfig } from "../lib/avatar";
import { isCheckinOpen } from "../lib/tournament/checkin";
import { LinkedAccounts } from "./LinkedAccounts";
import { CsStats } from "./CsStats";
import { NotificationsPanel, type NotificationItem } from "./NotificationsPanel";
import { roFormat } from "../lib/datetime";
import { redirect } from "next/navigation";
import { safeNext } from "../lib/auth/next";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu", robots: { index: false } };

const STATE_CHIP: Record<string, { label: string; tone: string }> = {
  draft: { label: "Roster incomplet", tone: "muted" },
  complete: { label: "Gata de trimis", tone: "warn" },
  pending: { label: "În verificare", tone: "warn" },
  approved: { label: "Aprobat", tone: "ok" },
  rejected: { label: "Respins", tone: "err" },
  waitlisted: { label: "Listă de așteptare", tone: "warn" },
  checked_in: { label: "Check-in făcut", tone: "ok" },
  no_show: { label: "Absent", tone: "err" },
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
  const stats: PosterStat[] = [
    { v: <CountUp value={totalPoints} />, k: "puncte BLG", tone: "prize" },
    { v: <CountUp value={approvedCount} />, k: approvedCount === 1 ? "turneu" : "turnee" },
    { v: <CountUp value={prizes.length} />, k: prizes.length === 1 ? "trofeu" : "trofee" },
    ...(winRate != null ? [{ v: `${Math.round(winRate)}%`, k: `win rate, ${matchStats.played} meciuri` }] : []),
  ];

  return (
    <>
      <AccountHero>
        <PosterFeature
          context={memberSince ? `Membru din ${memberSince}` : undefined}
          headline={
            <span className="ac-name">
              <Link href="/cont/avatar" className="ac-name-av" aria-label="Editează avatarul">
                <BlgAvatar config={avatarConfig} label="" />
              </Link>
              {displayName}
            </span>
          }
          headlineAs="h1"
          stats={stats}
          actions={
            <>
              <Link href="/turnee" className="btn-primary">Turnee deschise<span className="arrow">→</span></Link>
              {player?.slug && <Link href={`/jucatori/${player.slug}`} className="btn-ghost">Profilul public</Link>}
            </>
          }
          media={
            <LinkedAccounts
              faceit={player?.faceitId && player.faceitNickname
                ? { nickname: player.faceitNickname, elo: player.faceitElo ?? null, level: player.faceitSkillLevel ?? null }
                : null}
              discord={player?.discord ?? null}
            />
          }
        >
          {matchStats.form.length > 0 && (
            <p className="ac-form"><span>Formă pe BLG</span><WinLossStrip form={matchStats.form} /></p>
          )}
        </PosterFeature>
      </AccountHero>

      <div className="ac-body">
        {(connectionMessages.length > 0 || checkins.length > 0 || invitations.length > 0) && (
          <ul className="ac-notices" aria-label="De făcut">
            {connectionMessages.map((message, index) => (
              <li key={`${message.text}-${index}`} data-tone={message.tone}>{message.text}</li>
            ))}
            {checkins.map((registration) => (
              <li key={registration.id} data-tone="warn">
                <Link href={`/turnee/${registration.tournamentSlug}/inscriere`}>
                  Check-in deschis la <b>{registration.tournamentName}</b> <ArrowUpRight size={14} aria-hidden />
                </Link>
              </li>
            ))}
            {invitations.map((invitation) => (
              <li key={invitation.teamId} data-tone="info">
                <Link href="/cont/echipe">
                  <b>{invitation.teamName}</b> te-a invitat în echipă <ArrowUpRight size={14} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {player?.faceitId && <CsStats faceitId={player.faceitId} />}

        <div className="ac-grid">
          <div className="ac-main">
            <section className="ac-block" aria-labelledby="overview-tournaments">
              <div className="ac-block-head">
                <h2 className="ac-h" id="overview-tournaments">Turneele mele</h2>
                <Link href="/turnee" className="ac-link">Toate turneele</Link>
              </div>
              {registrations.length === 0 ? (
                <div className="ac-empty">
                  <p>Nu te-ai înscris încă la niciun turneu.</p>
                  <Link href="/turnee" className="btn-primary">Vezi turneele<span className="arrow">→</span></Link>
                </div>
              ) : (
                <div className="ac-list">
                  {registrations.map((registration) => {
                    const state = STATE_CHIP[registration.state] ?? STATE_CHIP.pending;
                    return (
                      <Link
                        key={registration.id}
                        href={`/turnee/${registration.tournamentSlug}/inscriere`}
                        className="ac-row"
                      >
                        <span className="ac-row-main">
                          <b>{registration.tournamentName}</b>
                          <small>{registration.mode === "team" && registration.teamName ? registration.teamName : "Solo"}</small>
                        </span>
                        <span className="ac-chip" data-tone={state.tone}>
                          {state.label}{registration.state === "waitlisted" && registration.waitlistPosition != null ? ` #${registration.waitlistPosition}` : ""}
                        </span>
                        <ArrowUpRight size={15} aria-hidden className="ac-row-go" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="ac-block" aria-labelledby="overview-teams">
              <div className="ac-block-head">
                <h2 className="ac-h" id="overview-teams">Echipe</h2>
                <Link href="/cont/echipe" className="ac-link">{teams.length > 0 ? "Toate echipele" : "Creează echipa"}</Link>
              </div>
              {teams.length === 0 ? (
                <div className="ac-empty">
                  <p>Nu ești în nicio echipă.</p>
                  <Link href="/cont/echipe/new" className="btn-primary">Creează echipa<span className="arrow">→</span></Link>
                </div>
              ) : (
                <div className="ac-list">
                  {teams.slice(0, 4).map((team) => {
                    const teamStat = teamStats.get(team.id);
                    return (
                      <Link key={team.id} href={`/cont/echipe/${team.id}`} className="ac-row">
                        <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={40} />
                        <span className="ac-row-main">
                          <b>{team.name}</b>
                          <small>{team.captain ? "Căpitan" : "Jucător"}, {teamStat?.members ?? 0} membri</small>
                        </span>
                        <span className="ac-row-num">{teamStat?.avgElo ?? "—"}<small>ELO</small></span>
                        <ArrowUpRight size={15} aria-hidden className="ac-row-go" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {prizes.length > 0 && (
              <section className="ac-block" aria-labelledby="overview-trophies">
                <div className="ac-block-head">
                  <h2 className="ac-h" id="overview-trophies">Trofee</h2>
                </div>
                <div className="ac-list">
                  {prizes.map((prize) => (
                    <Link key={prize.id} href={`/turnee/${prize.slug}`} className="ac-row">
                      <Trophy size={24} className="ac-row-trophy" />
                      <span className="ac-row-main"><b>{prize.name}</b></span>
                      <span className="ac-row-prize">{prize.prize || "Câștigător"}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="ac-side">
            <NotificationsPanel items={notifications} unreadCount={unreadCount} />
          </aside>
        </div>
      </div>
    </>
  );
}
