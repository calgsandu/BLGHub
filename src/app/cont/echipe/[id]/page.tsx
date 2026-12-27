import Link from "next/link";
import { ArrowUpRight, Crown, RotateCcw, UserMinus, UserRound } from "lucide-react";
import { Trophy } from "../../../components/Icons";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { teams } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { getTeamMembersDetailed, getTeamTournaments } from "../../../lib/db/queries/teams";
import { TeamBadge } from "../../../components/TeamBadge";
import { BlgAvatar } from "../../../components/BlgAvatar";
import { CountUp } from "../../../components/CountUp";
import { PosterFeature, type PosterStat } from "../../../components/PosterHero";
import { AccountHero } from "../../AccountHero";
import { InviteForm } from "./InviteForm";
import { TeamLogoEditor } from "./TeamLogoEditor";
import { removeMember } from "../actions";

export const dynamic = "force-dynamic";

const ROLE_ICON = { captain: Crown, player: UserRound, sub: RotateCcw } as const;
const ROLE_LABEL = { captain: "căpitan", player: "jucător", sub: "rezervă" } as const;

export default async function TeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teamId = Number(id);
  const user = await getCurrentUser();
  if (!user) return null;

  const player = await getPlayerByUserId(user.id);
  const [team] = Number.isInteger(teamId) ? await db.select().from(teams).where(eq(teams.id, teamId)) : [];
  const members = team ? await getTeamMembersDetailed(teamId) : [];
  const isCaptain = player != null && player.id === team?.captainPlayerId;
  // Lista arată și cine a fost invitat: o văd doar cei din echipă.
  if (!team || !(isCaptain || members.some((member) => member.id === player?.id))) {
    return <div className="ac-body"><div className="ac-empty"><p>Echipă negăsită.</p><Link href="/cont/echipe" className="btn-ghost">Înapoi la echipe</Link></div></div>;
  }

  const tournaments = await getTeamTournaments(teamId);
  const activeMembers = members.filter((member) => member.status === "active");
  const elos = activeMembers.map((member) => member.faceitElo).filter((elo): elo is number => elo != null);
  const averageElo = elos.length ? Math.round(elos.reduce((sum, elo) => sum + elo, 0) / elos.length) : null;
  const wins = tournaments.filter((tournament) => tournament.won).length;

  const stats: PosterStat[] = [
    { v: <CountUp value={activeMembers.length} />, k: "membri" },
    { v: <CountUp value={tournaments.length} />, k: tournaments.length === 1 ? "turneu" : "turnee" },
    { v: <CountUp value={wins} />, k: wins === 1 ? "victorie" : "victorii", tone: wins > 0 ? "prize" : undefined },
    ...(averageElo != null ? [{ v: <CountUp value={averageElo} />, k: "ELO mediu" }] : []),
  ];
  const badge = <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={180} />;

  return (
    <>
      <AccountHero>
        <PosterFeature
          context={<Link href="/cont/echipe">← Echipele mele</Link>}
          headline={team.name}
          headlineAs="h1"
          stats={stats}
          media={
            <span className="ac-team-mark">
              {isCaptain ? <TeamLogoEditor teamId={teamId} logoUrl={team.logoUrl}>{badge}</TeamLogoEditor> : badge}
            </span>
          }
        >
          <p className="ph-desc">{[team.tag ? `[${team.tag}]` : null, isCaptain ? "Ești căpitanul" : "Ești în roster"].filter(Boolean).join(", ")}</p>
          <Link href={`/echipe/${team.id}`} className="ac-link">Pagina publică a echipei →</Link>
        </PosterFeature>
      </AccountHero>

      <div className="ac-body">
        <div className="ac-grid">
          <section className="ac-block ac-main" aria-labelledby="team-roster">
            <div className="ac-block-head">
              <h2 className="ac-h" id="team-roster">Roster ({members.length})</h2>
            </div>
            <div className="ac-list">
              {members.map((member) => {
                const RoleIcon = ROLE_ICON[member.role];
                return (
                  <div key={member.id} className="ac-row" data-status={member.status}>
                    <span className="ac-face"><BlgAvatar config={member.avatarConfig} label="" /></span>
                    <span className="ac-row-main">
                      {member.slug ? (
                        <Link href={`/jucatori/${member.slug}`}><b>{member.gamertag ?? member.name}</b></Link>
                      ) : (
                        <b>{member.gamertag ?? member.name}</b>
                      )}
                      <small><RoleIcon size={11} aria-hidden /> {ROLE_LABEL[member.role]}{member.status === "invited" ? ", invitat" : ""}</small>
                    </span>
                    <span className="ac-row-meta">
                      {member.faceitLevel != null && <span className={`lvl-badge lvl-${member.faceitLevel}`}>LVL {member.faceitLevel}</span>}
                      {member.faceitElo != null && <span className="ac-row-num">{member.faceitElo}<small>ELO</small></span>}
                    </span>
                    {isCaptain && member.id !== player?.id && (
                      <form action={removeMember.bind(null, teamId, member.id)}>
                        <button type="submit" className="ac-icon-btn" title="Scoate din echipă" aria-label={`Scoate ${member.gamertag ?? member.name} din echipă`}>
                          <UserMinus size={15} aria-hidden />
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
            {isCaptain && <InviteForm teamId={teamId} />}
          </section>

          <aside className="ac-side">
            <section className="ac-block" aria-labelledby="team-campaigns">
              <div className="ac-block-head">
                <h2 className="ac-h" id="team-campaigns">Turnee jucate</h2>
              </div>
              {tournaments.length === 0 ? (
                <div className="ac-empty">
                  <p>Echipa n-a jucat încă niciun turneu.</p>
                  <Link href="/turnee" className="btn-ghost">Vezi turneele</Link>
                </div>
              ) : (
                <div className="ac-list">
                  {tournaments.map((tournament) => (
                    <Link key={tournament.id} href={`/turnee/${tournament.slug}`} className="ac-row">
                      <span className="ac-row-main"><b>{tournament.name}</b><small>{tournament.gameShort}</small></span>
                      {tournament.won ? <span className="ac-row-prize"><Trophy size={16} /> Victorie</span> : <ArrowUpRight size={15} aria-hidden className="ac-row-go" />}
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
