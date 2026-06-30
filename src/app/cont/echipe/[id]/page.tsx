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
  if (!team) return <div className="ls-wrap"><p style={{ color: "var(--fg-3)" }}>Echipă negăsită.</p></div>;

  const isCaptain = player?.id === team.captainPlayerId;

  const members = await db
    .select({ id: players.id, name: players.name, gamertag: players.gamertag, role: teamMembers.role, status: teamMembers.status })
    .from(teamMembers)
    .innerJoin(players, eq(teamMembers.playerId, players.id))
    .where(eq(teamMembers.teamId, teamId));

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>{team.name}{team.tag ? <span className="accent"> [{team.tag}]</span> : null}</h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>Roster</h2>
          {members.map((m) => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <span style={{ flex: 1 }}>{m.gamertag ?? m.name}</span>
              <span style={{ color: "var(--fg-3)", fontSize: 13 }}>{m.role} · {m.status}</span>
              {isCaptain && m.id !== player?.id && (
                <form action={removeMember.bind(null, teamId, m.id)}>
                  <button type="submit" className="reg-btn-ghost" style={{ padding: "2px 8px", fontSize: 12 }}>Scoate</button>
                </form>
              )}
            </div>
          ))}
        </section>

        {isCaptain && <InviteForm teamId={teamId} />}
      </div>
    </>
  );
}
