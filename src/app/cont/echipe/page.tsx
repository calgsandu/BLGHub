import Link from "next/link";
import { ArrowUpRight, Crown, Plus, Swords, Trophy, Users } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId, getMyTeams, getTeamMemberships, getPendingInvitations } from "../../lib/db/queries/account";
import { getTeamCardStats, getTeamMembersDetailed } from "../../lib/db/queries/teams";
import { TeamBadge } from "../../components/TeamBadge";
import { BlgAvatar } from "../../components/BlgAvatar";
import { AccountPageHeader } from "../AccountPageHeader";
import { acceptInvite, declineInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipele mele - BLG Hub", robots: { index: false } };

export default async function TeamsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);

  if (!player) {
    return <div className="aw-page"><div className="aw-empty-state"><p>Profilul nu a putut fi încărcat. Reîncarcă pagina.</p></div></div>;
  }

  const [captainTeams, memberships, invitations] = await Promise.all([
    getMyTeams(player.id),
    getTeamMemberships(player.id),
    getPendingInvitations(player.id),
  ]);
  const teams = [
    ...captainTeams.map((team) => ({ ...team, captain: true })),
    ...memberships.map((team) => ({ ...team, captain: false })),
  ];
  const stats = await getTeamCardStats(teams.map((team) => team.id));
  const rosters = new Map(
    await Promise.all(teams.map(async (team) => [team.id, await getTeamMembersDetailed(team.id)] as const)),
  );

  return (
    <div className="aw-page aw-team-index">
      <AccountPageHeader
        index="02 / SQUADS"
        title="Echipele mele"
        description="Rosterele în care lupți și echipele pe care le conduci."
        actions={
          <Link href="/cont/echipe/new" className="aw-primary-action">
            <Plus size={15} aria-hidden /> Echipă nouă
          </Link>
        }
      />

      {invitations.length > 0 && (
        <section className="aw-invite-queue" aria-labelledby="team-invitations">
          <header>
            <span>Action queue</span>
            <h2 id="team-invitations">Invitații în așteptare</h2>
            <b>{invitations.length.toString().padStart(2, "0")}</b>
          </header>
          <div>
            {invitations.map((invitation) => (
              <article key={invitation.teamId} className="aw-invite-row">
                <TeamBadge name={invitation.teamName} size={38} />
                <span><b>{invitation.teamName}</b><small>Te vrea în roster</small></span>
                <div>
                  <form action={acceptInvite.bind(null, invitation.teamId)}>
                    <button type="submit" className="aw-primary-action">Acceptă</button>
                  </form>
                  <form action={declineInvite.bind(null, invitation.teamId)}>
                    <button type="submit" className="aw-text-action">Refuză</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {teams.length === 0 ? (
        <section className="aw-empty-state aw-team-empty">
          <Users size={34} aria-hidden />
          <span>Roster / 00</span>
          <h2>Nu ai încă o echipă.</h2>
          <p>Deschide un roster nou și invită jucătorii cu care vrei să intri în turneu.</p>
          <Link href="/cont/echipe/new" className="aw-primary-action">Creează prima echipă <ArrowUpRight size={15} aria-hidden /></Link>
        </section>
      ) : (
        <section className="aw-team-collection" aria-label="Echipe">
          <header className="aw-collection-head">
            <span>Roster hangar</span>
            <b>{teams.length.toString().padStart(2, "0")} active</b>
          </header>
          <div className="aw-team-grid">
            {teams.map((team, index) => {
              const teamStat = stats.get(team.id);
              const roster = rosters.get(team.id) ?? [];
              return (
                <Link key={team.id} href={`/cont/echipe/${team.id}`} className="aw-team-card">
                  <span className="aw-team-card-no">{String(index + 1).padStart(2, "0")}</span>
                  <div className="aw-team-card-head">
                    <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={62} />
                    <div>
                      <span>{team.tag ? `[${team.tag}]` : "[BLG]"}</span>
                      <h2>{team.name}</h2>
                      <small>{team.captain ? <><Crown size={11} aria-hidden /> Căpitan</> : "Jucător activ"}</small>
                    </div>
                  </div>

                  <div className="aw-team-roster-stack" aria-label={`${roster.length} membri`}>
                    {roster.slice(0, 5).map((member) => (
                      <span key={member.id} className="aw-mini-avatar" title={member.gamertag ?? member.name}>
                        <BlgAvatar config={member.avatarConfig} label="" />
                      </span>
                    ))}
                    {roster.length > 5 && <span className="aw-roster-more">+{roster.length - 5}</span>}
                  </div>

                  <div className="aw-team-card-stats">
                    <span><Users size={13} aria-hidden /><b>{teamStat?.members ?? 0}</b><small>Membri</small></span>
                    <span><Swords size={13} aria-hidden /><b>{teamStat?.avgElo ?? "—"}</b><small>ELO mediu</small></span>
                    <span><Trophy size={13} aria-hidden /><b>{teamStat?.wins ?? 0}</b><small>Victorii</small></span>
                  </div>
                  <span className="aw-team-open">Deschide roster <ArrowUpRight size={14} aria-hidden /></span>
                </Link>
              );
            })}

            <Link href="/cont/echipe/new" className="aw-team-card aw-team-card-new">
              <Plus size={30} aria-hidden />
              <span><b>Roster nou</b><small>Construiește următoarea echipă</small></span>
              <ArrowUpRight size={18} aria-hidden />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
