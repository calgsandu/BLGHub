import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId, getMyTeams, getTeamMemberships, getPendingInvitations } from "../../lib/db/queries/account";
import { getTeamCardStats, getTeamMembersDetailed } from "../../lib/db/queries/teams";
import { TeamBadge } from "../../components/TeamBadge";
import { BlgAvatar } from "../../components/BlgAvatar";
import { AccountHero, AccountTitle } from "../AccountHero";
import { acceptInvite, declineInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipele mele", robots: { index: false } };

export default async function TeamsPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);

  if (!player) {
    return <div className="ac-body"><p className="ac-note">Profilul nu a putut fi încărcat. Reîncarcă pagina.</p></div>;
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
    <>
      <AccountHero>
        <AccountTitle title="Echipele mele">
          <Link href="/cont/echipe/new" className="btn-primary"><Plus size={16} aria-hidden /> Echipă nouă</Link>
        </AccountTitle>
      </AccountHero>

      <div className="ac-body">
        {invitations.length > 0 && (
          <section className="ac-block" aria-labelledby="team-invitations">
            <div className="ac-block-head">
              <h2 className="ac-h" id="team-invitations">Invitații ({invitations.length})</h2>
            </div>
            <div className="ac-list">
              {invitations.map((invitation) => (
                <div key={invitation.teamId} className="ac-row">
                  <TeamBadge name={invitation.teamName} size={40} />
                  <span className="ac-row-main"><b>{invitation.teamName}</b><small>Te invită în roster</small></span>
                  <span className="ac-row-actions">
                    <form action={acceptInvite.bind(null, invitation.teamId)}>
                      <button type="submit" className="btn-primary btn-sm">Acceptă</button>
                    </form>
                    <form action={declineInvite.bind(null, invitation.teamId)}>
                      <button type="submit" className="btn-ghost btn-sm">Refuză</button>
                    </form>
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {teams.length === 0 ? (
          <div className="ac-empty ac-empty-lg">
            <p>Nu ești încă în nicio echipă. Creează una și invită-ți coechipierii.</p>
            <Link href="/cont/echipe/new" className="btn-primary">Creează prima echipă<span className="arrow">→</span></Link>
          </div>
        ) : (
          <div className="ac-teams">
            {teams.map((team) => {
              const teamStat = stats.get(team.id);
              const roster = rosters.get(team.id) ?? [];
              return (
                <Link key={team.id} href={`/cont/echipe/${team.id}`} className="ac-team">
                  <div className="ac-team-head">
                    <TeamBadge name={team.name} tag={team.tag} logoUrl={team.logoUrl} size={56} />
                    <span className="ac-row-main">
                      <b>{team.name}</b>
                      <small>{[team.tag, team.captain ? "căpitan" : "jucător"].filter(Boolean).join(", ")}</small>
                    </span>
                  </div>
                  {roster.length > 0 && (
                    <div className="ac-team-roster" aria-label={`${roster.length} membri`}>
                      {roster.slice(0, 5).map((member) => (
                        <span key={member.id} className="ac-team-face" title={member.gamertag ?? member.name}>
                          <BlgAvatar config={member.avatarConfig} label="" />
                        </span>
                      ))}
                      {roster.length > 5 && <span className="ac-team-more">+{roster.length - 5}</span>}
                    </div>
                  )}
                  <dl className="ac-team-stats">
                    <div><dt>membri</dt><dd>{teamStat?.members ?? 0}</dd></div>
                    <div><dt>ELO mediu</dt><dd>{teamStat?.avgElo ?? "—"}</dd></div>
                    <div><dt>victorii</dt><dd>{teamStat?.wins ?? 0}</dd></div>
                  </dl>
                  <ArrowUpRight size={16} aria-hidden className="ac-team-go" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
