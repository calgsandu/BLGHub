import { eq, asc } from "drizzle-orm";
import { db, safe } from "../index";
import { tournaments, tournamentFormats, tournamentEntries, games, players, teams } from "../schema";
import type { Tournament, PodiumEntry, GalleryItem, BracketData } from "../schema";
import { tournamentWinner } from "../../tournament/winner";

export type TournamentView = {
  id: number;
  gameSlug: string;
  name: string;
  slug: string;
  description: string | null;
  startsAt: Date | null;
  prize: string | null;
  maxSlots: number | null;
  status: "open" | "closing" | "full" | "past";
  mode: "team" | "solo";
  format: string | null;
  imageUrl: string | null;
};

export type PastTournamentView = TournamentView & { winner: string | null };

export async function getActiveTournaments(): Promise<TournamentView[]> {
  return safe(fetchActiveTournaments(), []);
}
async function fetchActiveTournaments(): Promise<TournamentView[]> {
  const rows = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name,
      slug: tournaments.slug, description: tournaments.description,
      startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      format: tournamentFormats.name, imageUrl: tournaments.imageUrl,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .orderBy(asc(tournaments.startsAt));
  return rows.filter((r) => r.status !== "past");
}

export async function getPastTournaments(): Promise<PastTournamentView[]> {
  return safe(fetchPastTournaments(), []);
}
async function fetchPastTournaments(): Promise<PastTournamentView[]> {
  const rows = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name,
      slug: tournaments.slug, description: tournaments.description,
      startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      format: tournamentFormats.name, imageUrl: tournaments.imageUrl,
      winnerPlayer: players.name, winnerTeam: teams.name, podium: tournaments.podium,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(players, eq(tournaments.winnerPlayerId, players.id))
    .leftJoin(teams, eq(tournaments.winnerTeamId, teams.id))
    .orderBy(asc(tournaments.startsAt));
  return rows
    .filter((r) => r.status === "past")
    .map(({ winnerPlayer, winnerTeam, podium, ...r }) => ({ ...r, winner: tournamentWinner(winnerPlayer, winnerTeam, podium) }));
}

export async function getTournamentById(id: number): Promise<Tournament | undefined> {
  const [row] = await db.select().from(tournaments).where(eq(tournaments.id, id));
  return row;
}

export type TournamentDetailView = {
  id: number; gameSlug: string; name: string; slug: string; description: string | null;
  startsAt: Date | null; prize: string | null; maxSlots: number | null;
  status: "open" | "closing" | "full" | "past"; mode: "team" | "solo";
  scoreMode: "score" | "winner_only";
  format: string | null; location: string | null; imageUrl: string | null;
  entryFee: string | null; participants: number | null;
  podium: PodiumEntry[]; gallery: GalleryItem[]; winner: string | null;
  recap: string | null; bracketData: BracketData | null;
};

export async function getTournamentDetail(slug: string): Promise<TournamentDetailView | undefined> {
  const [row] = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name, slug: tournaments.slug,
      description: tournaments.description, startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      scoreMode: tournaments.scoreMode,
      format: tournamentFormats.name, location: tournaments.location, imageUrl: tournaments.imageUrl,
      entryFee: tournaments.entryFee, participants: tournaments.participants, podium: tournaments.podium,
      gallery: tournaments.gallery, recap: tournaments.recap, bracketData: tournaments.bracketData,
      winnerPlayer: players.name, winnerTeam: teams.name,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(players, eq(tournaments.winnerPlayerId, players.id))
    .leftJoin(teams, eq(tournaments.winnerTeamId, teams.id))
    .where(eq(tournaments.slug, slug));
  if (!row) return undefined;
  const { winnerPlayer, winnerTeam, ...rest } = row;
  const podium = rest.podium ?? [];
  return { ...rest, podium, gallery: rest.gallery ?? [], bracketData: rest.bracketData ?? null, winner: tournamentWinner(winnerPlayer, winnerTeam, podium) };
}

export type TournamentAdminRow = {
  id: number;
  name: string;
  gameName: string;
  status: "open" | "closing" | "full" | "past";
  mode: "team" | "solo";
  startsAt: Date | null;
};

export async function getTournamentAdminList(): Promise<TournamentAdminRow[]> {
  return db
    .select({
      id: tournaments.id,
      name: tournaments.name,
      gameName: games.name,
      status: tournaments.status,
      mode: tournaments.mode,
      startsAt: tournaments.startsAt,
    })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .orderBy(asc(tournaments.startsAt));
}

export type TournamentEntryRow = {
  id: number;
  displayName: string;
  seed: number | null;
};

export async function getEntriesForTournament(tournamentId: number): Promise<TournamentEntryRow[]> {
  const rows = await db
    .select({
      id: tournamentEntries.id,
      seed: tournamentEntries.seed,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(tournamentEntries)
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(tournamentEntries.tournamentId, tournamentId));
  return rows.map(({ playerName, teamName, ...r }) => ({
    ...r,
    displayName: playerName ?? teamName ?? "—",
  }));
}
