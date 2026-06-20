import { eq, asc } from "drizzle-orm";
import { db } from "../index";
import { tournaments, tournamentFormats, games, players, teams } from "../schema";

export type TournamentView = {
  id: number;
  gameSlug: string;
  name: string;
  slug: string;
  startsAt: Date | null;
  prize: string | null;
  maxSlots: number | null;
  status: "open" | "closing" | "full" | "past";
  mode: "team" | "solo";
  format: string | null;
};

export type PastTournamentView = TournamentView & { winner: string | null };

export async function getActiveTournaments(): Promise<TournamentView[]> {
  const rows = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name,
      slug: tournaments.slug, startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      format: tournamentFormats.name,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .orderBy(asc(tournaments.startsAt));
  return rows.filter((r) => r.status !== "past");
}

export async function getPastTournaments(): Promise<PastTournamentView[]> {
  const rows = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name,
      slug: tournaments.slug, startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      format: tournamentFormats.name,
      winnerPlayer: players.name, winnerTeam: teams.name,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(players, eq(tournaments.winnerPlayerId, players.id))
    .leftJoin(teams, eq(tournaments.winnerTeamId, teams.id))
    .orderBy(asc(tournaments.startsAt));
  return rows
    .filter((r) => r.status === "past")
    .map(({ winnerPlayer, winnerTeam, ...r }) => ({ ...r, winner: winnerPlayer ?? winnerTeam ?? null }));
}
