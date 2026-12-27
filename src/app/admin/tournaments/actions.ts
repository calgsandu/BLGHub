"use server";
import { revalidateSite } from "../../lib/revalidate";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { matches, tournaments, playerRankingPoints } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { slugify, parseRequired, type ActionState, isUniqueViolation } from "../../lib/admin/validation";
import { parseGallery } from "../../lib/admin/gallery";
import { parseLocalInput } from "../../lib/datetime";
import { hasPlayedMatches } from "../../lib/tournament/service";

const STATUS = ["open","closing","full","past"] as const;
const MODES = ["team","solo"] as const;
const SCORE_MODES = ["score","winner_only"] as const;

/** Gol → null (se aplică valorile implicite); invalid → false. */
function parseRosterLimit(fd: FormData, name: string): number | null | false {
  const raw = parseRequired(fd, name);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : false;
}

function readTournament(fd: FormData): { error?: string; value?: Record<string, unknown> } {
  const name = parseRequired(fd, "name");
  const gameId = Number(parseRequired(fd, "gameId"));
  const mode = parseRequired(fd, "mode");
  const status = parseRequired(fd, "status") || "open";
  const scoreMode = parseRequired(fd, "scoreMode") || "score";
  if (!name) return { error: "Numele este obligatoriu." };
  if (!Number.isInteger(gameId) || gameId <= 0) return { error: "Alege un joc." };
  if (!MODES.includes(mode as typeof MODES[number])) return { error: "Mod invalid." };
  if (!STATUS.includes(status as typeof STATUS[number])) return { error: "Status invalid." };
  if (!SCORE_MODES.includes(scoreMode as typeof SCORE_MODES[number])) return { error: "Mod scor invalid." };
  const slug = parseRequired(fd, "slug") || slugify(name);
  const formatRaw = parseRequired(fd, "formatId");
  const startsRaw = parseRequired(fd, "startsAt");
  const maxRaw = parseRequired(fd, "maxSlots");
  const wpRaw = parseRequired(fd, "winnerPlayerId");
  const wtRaw = parseRequired(fd, "winnerTeamId");

  const rosterMin = parseRosterLimit(fd, "rosterMin");
  const rosterMax = parseRosterLimit(fd, "rosterMax");
  const subsMax = parseRosterLimit(fd, "subsMax");
  if (rosterMin === false || rosterMax === false || subsMax === false) {
    return { error: "Limitele de roster trebuie să fie numere întregi pozitive." };
  }
  if (rosterMin !== null && rosterMax !== null && rosterMin > rosterMax) {
    return { error: "Titulari minim nu poate depăși titulari maxim." };
  }

  return { value: {
    rosterMin, rosterMax, subsMax,
    name, slug, gameId, mode, status, scoreMode,
    countsForRanking: fd.get("countsForRanking") != null,
    description: parseRequired(fd, "description") || null,
    formatId: formatRaw ? Number(formatRaw) : null,
    startsAt: startsRaw ? parseLocalInput(startsRaw) : null,
    prize: parseRequired(fd, "prize") || null,
    maxSlots: maxRaw ? Number(maxRaw) : null,
    winnerPlayerId: wpRaw ? Number(wpRaw) : null,
    winnerTeamId: wtRaw ? Number(wtRaw) : null,
    faceitChampionshipId: parseRequired(fd, "faceitChampionshipId") || null,
    faceitGameKey: parseRequired(fd, "faceitGameKey") || null,
    location: parseRequired(fd, "location") || null,
    imageUrl: parseRequired(fd, "imageUrl") || null,
    gallery: parseGallery(parseRequired(fd, "gallery")),
    recap: parseRequired(fd, "recap") || null,
  } };
}

export async function createTournament(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readTournament(fd);
  if (error) return { error };
  try { await db.insert(tournaments).values(value as never); }
  catch (e) { return { error: isUniqueViolation(e) ? "Slug-ul există deja." : "Date invalide." }; }
  revalidateSite();
  redirect("/admin/tournaments");
}

export async function updateTournament(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readTournament(fd);
  if (error) return { error };
  const [current] = await db.select({ formatId: tournaments.formatId }).from(tournaments).where(eq(tournaments.id, id));
  const newFormat = current !== undefined && current.formatId !== value!.formatId;
  if (newFormat && (await hasPlayedMatches(id))) return { error: "Turneul a început, formatul nu mai poate fi schimbat." };
  try { await db.update(tournaments).set(value as never).where(eq(tournaments.id, id)); }
  catch (e) { return { error: isUniqueViolation(e) ? "Slug-ul există deja." : "Date invalide." }; }
  // Bracket-ul vechi e construit pe formatul vechi; nu s-a jucat nimic în el.
  if (newFormat) await db.delete(matches).where(eq(matches.tournamentId, id));
  // Scos din clasament → punctele deja acordate dispar imediat, nu la următorul recalc.
  if (!value!.countsForRanking) {
    await db.delete(playerRankingPoints).where(eq(playerRankingPoints.tournamentId, id));
  }
  revalidateSite();
  redirect("/admin/tournaments");
}

export async function deleteTournament(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournaments).where(eq(tournaments.id, id));
  revalidateSite();
  redirect("/admin/tournaments");
}
