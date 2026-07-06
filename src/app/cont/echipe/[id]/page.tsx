import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { teams, teamMembers, players } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { InviteForm } from "./InviteForm";
import { removeMember } from "../actions";

export const dynamic = "force-dynamic";

export default async function EchipaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teamId = Number(id);

  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);

  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team) return <div className="acc"><section className="acc-card"><p className="acc-empty">Echipă negăsită.</p></section></div>;

  const isCaptain = player?.id === team.captainPlayerId;

  const members = await db
    .select({ id: players.id, name: players.name, gamertag: players.gamertag, role: teamMembers.role, status: teamMembers.status })
    .from(teamMembers)
    .innerJoin(players, eq(teamMembers.playerId, players.id))
    .where(eq(teamMembers.teamId, teamId));

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 18 }}>
        <h1>{team.name}{team.tag ? <span className="accent"> [{team.tag}]</span> : null}</h1>
      </section>
      <div className="acc">
        <section className="acc-card">
          <h2 className="acc-card-title">Roster</h2>
          {members.map((m) => (
            <div key={m.id} className="acc-row">
              <span className="acc-row-main">{m.gamertag ?? m.name}</span>
              <div className="acc-actions" style={{ alignItems: "center" }}>
                <span className="acc-role">{m.role}{m.status === "invited" ? " · invitat" : ""}</span>
                {isCaptain && m.id !== player?.id && (
                  <form action={removeMember.bind(null, teamId, m.id)}>
                    <button type="submit" className="acc-btn-ghost acc-btn-sm">Scoate</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </section>

        {isCaptain && <InviteForm teamId={teamId} />}
      </div>
    </>
  );
}
