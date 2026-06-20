import { config } from "dotenv";
config({ path: ".env.local" });
import { db } from "./index";
import {
  games, players, teams, tournaments, tournamentFormats, tournamentEntries,
} from "./schema";

// Source data mirrors the original src/app/lib/data.ts (pre-migration).
const GAME_ROWS = [
  { slug: "cs2",    name: "Counter-Strike 2",   short: "CS2",      steamAppId: 730,     tint: "#F8C9D4", tag: "FPS",     live: true,  posY: "20%" },
  { slug: "dota",   name: "Dota 2",             short: "DOTA 2",   steamAppId: 570,     tint: "#C8E0F4", tag: "MOBA",    live: true,  posY: "30%" },
  { slug: "apex",   name: "Apex Legends",       short: "APEX",     steamAppId: 1172470, tint: "#FAD2A5", tag: "BR",      live: false, posY: "25%" },
  { slug: "fc24",   name: "EA SPORTS FC 24",    short: "EA FC",    steamAppId: 2195250, tint: "#C3E8D4", tag: "SPORTS",  live: true,  posY: "20%" },
  { slug: "tekken", name: "Tekken 8",           short: "TEKKEN 8", steamAppId: 1778820, tint: "#FCE8A2", tag: "FIGHT",   live: false, posY: "15%" },
  { slug: "pubg",   name: "PUBG: Battlegrounds",short: "PUBG",     steamAppId: 578080,  tint: "#E0CFF7", tag: "BR",      live: true,  posY: "28%" },
  { slug: "rocket", name: "Rocket League",      short: "ROCKET L.",steamAppId: 252950,  tint: "#A6E0FA", tag: "SPORTS",  live: false, posY: "22%" },
  { slug: "r6",     name: "Rainbow Six Siege",  short: "R6 SIEGE", steamAppId: 359550,  tint: "#FFC9B0", tag: "TAC FPS", live: true,  posY: "18%" },
] as const;

const ACTIVE = [
  { gameSlug: "cs2",    name: "BLG Open Cup",       slug: "blg-open-cup",       starts: "2026-05-24T18:00:00Z", prize: "50 000 MDL", max: 16, status: "open"    as const, mode: "team" as const, fmtName: "Dublu elim · BO3",  fmtKind: "double_elim" as const },
  { gameSlug: "dota",   name: "Aurochs League",     slug: "aurochs-league",     starts: "2026-06-01T20:00:00Z", prize: "25 000 MDL", max: 16, status: "open"    as const, mode: "team" as const, fmtName: "Single elim · BO3", fmtKind: "single_elim" as const },
  { gameSlug: "fc24",   name: "Chișinău Derby",     slug: "chisinau-derby",     starts: "2026-06-15T19:00:00Z", prize: "€2 500",     max: 32, status: "open"    as const, mode: "solo" as const, fmtName: "Group + KO",       fmtKind: "groups_ko"   as const },
  { gameSlug: "tekken", name: "BLG Fight Night",    slug: "blg-fight-night",    starts: "2026-06-21T21:00:00Z", prize: "10 000 MDL", max: 16, status: "closing" as const, mode: "solo" as const, fmtName: "Double elim",      fmtKind: "double_elim" as const },
  { gameSlug: "apex",   name: "Cupa Codrilor",      slug: "cupa-codrilor",      starts: "2026-07-05T17:00:00Z", prize: "15 000 MDL", max: 20, status: "open"    as const, mode: "team" as const, fmtName: "BR · 3 hărți",     fmtKind: "br_points"   as const },
  { gameSlug: "rocket", name: "Rocket Moldova Cup", slug: "rocket-moldova-cup", starts: "2026-07-12T18:00:00Z", prize: "5 000 MDL",  max: 16, status: "open"    as const, mode: "team" as const, fmtName: "3v3 · BO5",        fmtKind: "single_elim" as const },
];

const PAST = [
  { gameSlug: "cs2",    name: "BLG Open Cup #6",    slug: "blg-open-cup-6",    winner: "Nemesis",    mode: "team" as const, starts: "2026-04-12T18:00:00Z", prize: "50 000 MDL" },
  { gameSlug: "dota",   name: "Aurochs League S1",  slug: "aurochs-league-s1", winner: "Codru",      mode: "team" as const, starts: "2026-03-02T20:00:00Z", prize: "20 000 MDL" },
  { gameSlug: "fc24",   name: "Chișinău Derby '26", slug: "chisinau-derby-26", winner: "Maxim Rusu", mode: "solo" as const, starts: "2026-02-17T19:00:00Z", prize: "€2 000" },
  { gameSlug: "tekken", name: "BLG Fight Night #3", slug: "blg-fight-night-3", winner: "Ion Boroș",  mode: "solo" as const, starts: "2026-01-20T21:00:00Z", prize: "8 000 MDL" },
  { gameSlug: "apex",   name: "Cupa Codrilor #2",   slug: "cupa-codrilor-2",   winner: "Karpati",    mode: "team" as const, starts: "2025-12-08T17:00:00Z", prize: "12 000 MDL" },
  { gameSlug: "rocket", name: "Rocket MD Cup #1",   slug: "rocket-md-cup-1",   winner: "Voltage",    mode: "team" as const, starts: "2025-11-15T18:00:00Z", prize: "4 000 MDL" },
];

async function main() {
  // idempotent reset (order respects FKs)
  await db.delete(tournamentEntries);
  await db.delete(tournaments);
  await db.delete(tournamentFormats);
  await db.delete(teams);
  await db.delete(players);
  await db.delete(games);

  const gameRows = await db.insert(games).values(GAME_ROWS.map((g) => ({ ...g }))).returning();
  const gameId = (slug: string) => gameRows.find((g) => g.slug === slug)!.id;

  // formats: unique by (name, kind) across active tournaments
  const fmtSeen = new Map<string, { name: string; kind: typeof ACTIVE[number]["fmtKind"] }>();
  for (const t of ACTIVE) fmtSeen.set(`${t.fmtName}|${t.fmtKind}`, { name: t.fmtName, kind: t.fmtKind });
  const fmtRows = await db.insert(tournamentFormats)
    .values([...fmtSeen.values()].map((f) => ({ name: f.name, kind: f.kind, params: {} })))
    .returning();
  const fmtId = (name: string, kind: string) => fmtRows.find((f) => f.name === name && f.kind === kind)!.id;

  await db.insert(tournaments).values(ACTIVE.map((t) => ({
    gameId: gameId(t.gameSlug), name: t.name, slug: t.slug,
    startsAt: new Date(t.starts), prize: t.prize, maxSlots: t.max,
    status: t.status, mode: t.mode, formatId: fmtId(t.fmtName, t.fmtKind),
  })));

  // winners become players (solo) or teams (team); set winner refs on past tournaments
  for (const p of PAST) {
    let winnerPlayerId: number | null = null;
    let winnerTeamId: number | null = null;
    if (p.mode === "solo") {
      const [pl] = await db.insert(players).values({ name: p.winner }).returning();
      winnerPlayerId = pl.id;
    } else {
      const [tm] = await db.insert(teams).values({ name: p.winner }).returning();
      winnerTeamId = tm.id;
    }
    await db.insert(tournaments).values({
      gameId: gameId(p.gameSlug), name: p.name, slug: p.slug,
      startsAt: new Date(p.starts), prize: p.prize, maxSlots: null,
      status: "past", mode: p.mode, formatId: null,
      winnerPlayerId, winnerTeamId,
    });
  }

  console.log("Seed complete.");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
