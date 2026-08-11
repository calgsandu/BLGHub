import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Crown, RotateCcw, Trophy, UserMinus, UserRound, Users } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { teams } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { getTeamMembersDetailed, getTeamTournaments } from "../../../lib/db/queries/teams";
import { TeamBadge } from "../../../components/TeamBadge";
import { BlgAvatar } from "../../../components/BlgAvatar";
import { CountUp } from "../../../components/CountUp";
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
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team) {
    return <div className="aw-page"><div className="aw-empty-state"><p>Echipă negăsită.</p><Link href="/cont/echipe">Înapoi la echipe</Link></div></div>;
  }

  const isCaptain = player?.id === team.captainPlayerId;
  const [members, tournaments] = await Promise.all([
    getTeamMembersDetailed(teamId),
    getTeamTournaments(teamId),
  ]);
  const activeMembers = members.filter((member) => member.status === "active");
  const elos = activeMembers.map((member) => member.faceitElo).filter((elo): elo is number => elo != null);
  const averageElo = elos.length ? Math.round(elos.reduce((sum, elo) => sum + elo, 0) / elos.length) : null;
  const wins = tournaments.filter((tournament) => tournament.won).length;

  return (
    <div className="aw-page aw-team-detail">
      <Link href="/cont/echipe" className="aw-back-link">
        <ArrowLeft size={14} aria-hidden /> Toate echipele
      </Link>

      <section className="aw-team-masthead" aria-labelledby="team-name">
        <span className="aw-team-mast-index">SQUAD / {String(team.id).padStart(3, "0")}</span>
        <div className="aw-team-mast-mark">
          {isCaptain ? (
            <TeamLogoEditor teamId={teamId} logoUrl={team.logoUrl}>
              <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={104} />
            </TeamLogoEditor>
          ) : (
            <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={104} />
          )}
        </div>
        <div className="aw-team-mast-copy">
          <span>{team.tag ? `[${team.tag}]` : "BLG TEAM"}</span>
          <h1 id="team-name">{team.name}</h1>
          <p>{isCaptain ? "Comandă de căpitan activă" : "Membru activ în roster"}</p>
        </div>
        <div className="aw-team-mast-stats" aria-label="Statistici echipă">
          <div><b><CountUp value={activeMembers.length} /></b><span>Membri</span></div>
          <div><b><CountUp value={tournaments.length} /></b><span>Turnee</span></div>
          <div><b><CountUp value={wins} /></b><span>Victorii</span></div>
          <div><b>{averageElo != null ? <CountUp value={averageElo} /> : "—"}</b><span>ELO mediu</span></div>
        </div>
      </section>

      <div className="aw-team-detail-grid">
        <section className="aw-panel aw-roster-command" aria-labelledby="team-roster">
          <header className="aw-panel-head">
            <div><span>01 / Roster command</span><h2 id="team-roster">Line-up</h2></div>
            <b className="aw-panel-count">{members.length.toString().padStart(2, "0")}</b>
          </header>

          <div className="aw-roster-list">
            {members.map((member, index) => {
              const RoleIcon = ROLE_ICON[member.role];
              return (
                <article key={member.id} className="aw-roster-row" data-status={member.status}>
                  <span className="aw-roster-no">{String(index + 1).padStart(2, "0")}</span>
                  <span className="aw-roster-avatar"><BlgAvatar config={member.avatarConfig} label="" /></span>
                  <span className="aw-roster-player">
                    {member.slug ? (
                      <Link href={`/jucatori/${member.slug}`}>{member.gamertag ?? member.name}</Link>
                    ) : (
                      <b>{member.gamertag ?? member.name}</b>
                    )}
                    <small><RoleIcon size={11} aria-hidden /> {ROLE_LABEL[member.role]}{member.status === "invited" ? " · invitat" : ""}</small>
                  </span>
                  <span className="aw-roster-signal">
                    {member.faceitElo != null && <b>{member.faceitElo}<small>ELO</small></b>}
                    {member.faceitLevel != null && <span className={`lvl-badge lvl-${member.faceitLevel}`}>LVL {member.faceitLevel}</span>}
                    <span data-online={Boolean(member.discord)}>{member.discord ? "Discord ✓" : "Discord —"}</span>
                  </span>
                  {isCaptain && member.id !== player?.id && (
                    <form action={removeMember.bind(null, teamId, member.id)}>
                      <button type="submit" className="aw-icon-action" title="Scoate din echipă" aria-label={`Scoate ${member.gamertag ?? member.name} din echipă`}>
                        <UserMinus size={15} aria-hidden />
                      </button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>

          {isCaptain && <InviteForm teamId={teamId} />}
        </section>

        <aside className="aw-team-campaigns">
          <section className="aw-panel" aria-labelledby="team-campaigns">
            <header className="aw-panel-head">
              <div><span>02 / Campaign log</span><h2 id="team-campaigns">Turnee jucate</h2></div>
              <Trophy size={19} aria-hidden />
            </header>
            {tournaments.length === 0 ? (
              <div className="aw-empty-state aw-empty-inline">
                <p>Echipa nu a jucat încă niciun turneu.</p>
                <Link href="/turnee" className="aw-primary-action">Vezi turneele <ArrowUpRight size={14} aria-hidden /></Link>
              </div>
            ) : (
              <div className="aw-campaign-list">
                {tournaments.map((tournament, index) => (
                  <Link key={tournament.id} href={`/turnee/${tournament.slug}`} className="aw-campaign-row">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <div><b>{tournament.name}</b><small>{tournament.gameShort}</small></div>
                    {tournament.won ? <em><Trophy size={13} aria-hidden /> Victorie</em> : <ArrowUpRight size={14} aria-hidden />}
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="aw-team-readout" aria-label="Stare roster">
            <Users size={19} aria-hidden />
            <div><span>Roster signal</span><b>{activeMembers.length >= 5 ? "READY" : `${activeMembers.length}/5 ACTIVE`}</b></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
