import { notFound } from "next/navigation";
import { getTeamById, getTeamMemberIds } from "../../../lib/db/queries/teams";
import { getPlayers } from "../../../lib/db/queries/players";
import { TeamForm } from "../TeamForm";
import { MembersForm } from "../MembersForm";
import { updateTeam, setTeamMembers } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";
export const dynamic = "force-dynamic";
export default async function EditTeam({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const team = await getTeamById(Number(id));
  if (!team) notFound();
  const [players, checkedIds] = await Promise.all([
    getPlayers(),
    getTeamMemberIds(team.id),
  ]);
  return (
    <div>
      <h1>Editează: {team.name}</h1>
      <TeamForm action={updateTeam.bind(null, team.id)} team={team} />
      <MembersForm
        action={setTeamMembers.bind(null, team.id)}
        players={players}
        checkedIds={checkedIds}
      />
    </div>
  );
}
