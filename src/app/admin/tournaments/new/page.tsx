import { TournamentForm } from "../TournamentForm";
import { createTournament } from "../actions";
import { getGames } from "../../../lib/db/queries/games";
import { getFormats } from "../../../lib/db/queries/formats";
import { getPlayers } from "../../../lib/db/queries/players";
import { getTeams } from "../../../lib/db/queries/teams";
import { requireAdmin } from "../../../lib/auth/session";

export const metadata = { title: "Turneu nou" };

export const dynamic = "force-dynamic";

export default async function NewTournament() {
  await requireAdmin();
  const [games, formats, players, teams] = await Promise.all([
    getGames(),
    getFormats(),
    getPlayers(),
    getTeams(),
  ]);
  return (
    <div>
      <h1>Turneu nou</h1>
      <TournamentForm
        action={createTournament}
        games={games}
        formats={formats}
        players={players}
        teams={teams}
      />
    </div>
  );
}
