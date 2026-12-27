import { notFound } from "next/navigation";
import { TournamentForm } from "../../TournamentForm";
import { updateTournament } from "../../actions";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getGames } from "../../../../lib/db/queries/games";
import { getFormats } from "../../../../lib/db/queries/formats";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";
import { requireAdmin } from "../../../../lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SetupTab({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [tournament, games, formats, players, teams] = await Promise.all([
    getTournamentById(Number(id)),
    getGames(), getFormats(), getPlayers(), getTeams(),
  ]);
  if (!tournament) notFound();
  return (
    <div>
      <h2>Setup</h2>
      <TournamentForm
        action={updateTournament.bind(null, tournament.id)}
        games={games} formats={formats} players={players} teams={teams}
        tournament={tournament}
      />
    </div>
  );
}
