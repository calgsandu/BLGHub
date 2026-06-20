import { notFound } from "next/navigation";
import { TournamentForm } from "../TournamentForm";
import { updateTournament } from "../actions";
import { getTournamentById } from "../../../lib/db/queries/tournaments";
import { getGames } from "../../../lib/db/queries/games";
import { getFormats } from "../../../lib/db/queries/formats";
import { getPlayers } from "../../../lib/db/queries/players";
import { getTeams } from "../../../lib/db/queries/teams";

export const dynamic = "force-dynamic";

export default async function EditTournament({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tournament, games, formats, players, teams] = await Promise.all([
    getTournamentById(Number(id)),
    getGames(),
    getFormats(),
    getPlayers(),
    getTeams(),
  ]);
  if (!tournament) notFound();
  return (
    <div>
      <h1>Editează: {tournament.name}</h1>
      <TournamentForm
        action={updateTournament.bind(null, tournament.id)}
        games={games}
        formats={formats}
        players={players}
        teams={teams}
        tournament={tournament}
      />
    </div>
  );
}
