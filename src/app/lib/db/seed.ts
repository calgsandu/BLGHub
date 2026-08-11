import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  games, players, teams, teamMembers, tournaments, tournamentFormats, tournamentEntries,
  partners, playerRankingPoints,
} from "./schema";
import type { BracketData, GalleryItem } from "./schema";
import { awardForPlacement } from "../ranking/points";

// BLG ESPORTS — CS2 roster (per #anunturi MPL qualifier post). Nicknames double
// as FACEIT lookups; unresolved ones simply get a null ELO snapshot.
const BLG_ESPORTS = {
  name: "BLG ESPORTS", tag: "BLG",
  members: ["Haru-22", "DARK_lin4k", "Abraham27", "Baki", "Diss-OcciO", "Khiuks"],
};

// Best-effort CS2 ELO snapshot for a nickname; never throws. Direct FACEIT Data
// API call (the app's faceit/client is server-only, unusable from the seed script).
async function faceitSnapshot(nickname: string): Promise<{ elo: number | null; level: number | null; faceitNickname: string | null }> {
  const k = process.env.FACEIT_API_KEY?.trim();
  if (!k) return { elo: null, level: null, faceitNickname: null };
  try {
    const res = await fetch(`https://open.faceit.com/data/v4/players?nickname=${encodeURIComponent(nickname)}`, {
      headers: { Authorization: `Bearer ${k}`, Accept: "application/json" },
    });
    if (!res.ok) return { elo: null, level: null, faceitNickname: null };
    const p = (await res.json()) as { nickname?: string; games?: Record<string, { faceit_elo?: number; skill_level?: number }> };
    const g = p?.games?.["cs2"];
    return { elo: g?.faceit_elo ?? null, level: g?.skill_level ?? null, faceitNickname: p?.nickname ?? null };
  } catch {
    return { elo: null, level: null, faceitNickname: null };
  }
}

// Real partners of BLG HUB (per @blghub.md tournament posters).
const PARTNER_ROWS = [
  { name: "iziPlay",      url: "https://www.instagram.com/iziplay.md",   logoUrl: "/partners/iziplay.jpg",      tier: "principal" as const, sortOrder: 1 },
  { name: "NeoComputers", url: "https://www.instagram.com/neocomputermd", logoUrl: "/partners/neocomputers.jpg", tier: "partener"  as const, sortOrder: 2 },
  { name: "FB Kits",      url: "https://www.instagram.com/fbkits.store", logoUrl: "/partners/fbkits.jpg",        tier: "partener"  as const, sortOrder: 3 },
  { name: "Cinstit",      url: "https://www.instagram.com/cinstit.md",   logoUrl: "/partners/cinstit.jpg",      tier: "partener"  as const, sortOrder: 4 },
  { name: "3D Print",     url: "https://www.instagram.com/3dprint.md",   logoUrl: "/partners/3dprint.jpg",      tier: "partener"  as const, sortOrder: 5 },
];

// Real games BLG HUB runs (per @blghub.md): EA FC 26, CS2, UFC, Clash Royale.
// imageUrl = real promo art saved under public/games/ (preferred by the card art
// resolver); steamAppId kept only where Steam has usable capsule art (CS2).
const GAME_ROWS = [
  { slug: "eafc26",      name: "EA SPORTS FC 26",  short: "EA FC 26", steamAppId: 3405690, imageUrl: "/games/eafc26.jpg",      tint: "#C3E8D4", tag: "SPORTS",   live: true, posY: "22%" },
  { slug: "cs2",         name: "Counter-Strike 2", short: "CS2",      steamAppId: 730,     imageUrl: "/games/cs2.jpg",         tint: "#F8C9D4", tag: "FPS",      live: true, posY: "45%" },
  { slug: "ufc",         name: "EA Sports UFC",    short: "UFC",      steamAppId: null,    imageUrl: "/games/ufc.jpg",         tint: "#FCE8A2", tag: "FIGHT",    live: true, posY: "40%" },
  { slug: "clashroyale", name: "Clash Royale",     short: "CLASH R.", steamAppId: null,    imageUrl: "/games/clashroyale.jpg", tint: "#C8E0F4", tag: "STRATEGY", live: true, posY: "42%" },
  { slug: "dota2",       name: "Dota 2",           short: "DOTA 2",   steamAppId: 570,     imageUrl: null,                     tint: "#E0C7B0", tag: "MOBA",     live: false, posY: "30%" },
  { slug: "tekken8",     name: "Tekken 8",         short: "TEKKEN 8", steamAppId: 1778820, imageUrl: null,                     tint: "#E6B9C2", tag: "FIGHT",    live: false, posY: "28%" },
  { slug: "r6",          name: "Rainbow Six Siege", short: "R6",      steamAppId: 359550,  imageUrl: null,                     tint: "#B9CFE6", tag: "FPS",      live: false, posY: "30%" },
] as const;

// Real CS2 rosters from @blghub.md (BLG CS2 Cup #1).
const TEAM_ROWS = [
  { name: "OBLIVION", tag: "OBL", members: ["veXvo", "klasse91", "pickUP", "5h1zzu", "moonly"] },
  { name: "ALIVE",    tag: "ALV", members: ["Gr1ll1", "Dr4xN", "Duke", "Hyoteki", "PTN"] },
];

// Real tournaments BLG HUB has run to date (per @blghub.md). All in the past
// relative to now; the next editions are unannounced ("căutăm sponsori pentru
// viitoarele turnee"), so there are no open tournaments yet.
const ACTIVE: {
  gameSlug: string; name: string; slug: string; starts: string | null; prize: string | null;
  max: number | null; status: "open" | "closing" | "full"; mode: "team" | "solo";
  fmtName: string; fmtKind: "single_elim" | "double_elim" | "groups_ko" | "br_points"; desc: string;
}[] = [];

type PastRow = {
  gameSlug: string; name: string; slug: string; mode: "team" | "solo";
  starts: string; prize: string | null; fmtName: string;
  fmtKind: "single_elim" | "double_elim" | "groups_ko" | "br_points";
  winnerTeam: string | null; winnerPlayer: string | null;
  location: string | null; entryFee: string | null; participants: number | null;
  podium: { place: number; name: string; detail?: string }[];
  desc: string;
  recap?: string; bracketData?: BracketData; gallery?: GalleryItem[];
};

const PAST: PastRow[] = [
  {
    gameSlug: "clashroyale", name: "BLG Clash Royale Cup #1", slug: "blg-clash-royale-cup-1",
    mode: "solo", starts: "2025-08-22T15:00:00Z", prize: "500 lei", fmtName: "Single elim", fmtKind: "single_elim",
    winnerTeam: null, winnerPlayer: null,
    location: "Online — FACEIT", entryFee: null, participants: null, podium: [],
    desc: "Primul turneu dedicat comunității Clash Royale din Moldova. Prize pool 500 lei, participare gratuită, găzduit pe FACEIT.",
  },
  {
    gameSlug: "cs2", name: "BLG CS2 Cup #1", slug: "blg-cs2-cup-1",
    mode: "team", starts: "2025-10-04T12:00:00Z", prize: "2 500 lei + trofeu", fmtName: "Dublu elim · BO3", fmtKind: "double_elim",
    winnerTeam: "OBLIVION", winnerPlayer: null,
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: null, participants: null,
    podium: [{ place: 1, name: "OBLIVION" }, { place: 2, name: "ALIVE" }],
    desc: "Primul turneu CS2 LAN organizat de BLG HUB la iziPlay, în parteneriat cu FACEIT. 5v5, cele mai bune echipe din Moldova s-au luptat pentru titlu.",
  },
  {
    gameSlug: "ufc", name: "BLG UFC Cash Cup #1", slug: "blg-ufc-cash-cup-1",
    mode: "solo", starts: "2025-11-09T13:00:00Z", prize: "2 000 lei", fmtName: "Single elim · BO3", fmtKind: "single_elim",
    winnerTeam: null, winnerPlayer: null,
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: "100 lei", participants: null, podium: [],
    desc: "Cash cup la EA Sports UFC, intrare 100 lei. Premii 1000+ lei (10+ participanți) / 2000+ lei (25+). La iziPlay, str. Independenței 21.",
  },
  {
    gameSlug: "cs2", name: "BLG CS2 1v1 CUP", slug: "blg-cs2-1v1-cup",
    mode: "solo", starts: "2026-05-09T14:00:00Z", prize: "5 000 lei", fmtName: "Single elim", fmtKind: "single_elim",
    winnerTeam: null, winnerPlayer: null,
    location: "Online — FACEIT", entryFee: "150 lei", participants: null, podium: [],
    desc: "Primul turneu CS2 1v1 100% online al BLG Hub, găzduit pe FACEIT și deschis tuturor jucătorilor din Moldova. Fond premii 5 000 lei.",
  },
  {
    gameSlug: "eafc26", name: "BLG EA FC 26 DUO Summer Cup", slug: "blg-ea-fc-26-duo-summer-cup",
    mode: "team", starts: "2026-05-30T11:00:00Z", prize: "5 000 lei", fmtName: "Group + KO", fmtKind: "groups_ko",
    winnerTeam: null, winnerPlayer: null,
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: "250 lei / echipă", participants: 24,
    podium: [
      { place: 1, name: "mbullat7 & Britman" },
      { place: 2, name: "iRares & Victor Cebanov" },
    ],
    desc: "Turneu 2v2 EA FC 26 la iziPlay, format grupe + play-off, cu regula One-Time Use (fiecare echipă folosită o singură dată). Fond premii 5 000 lei.",
  },
  {
    gameSlug: "cs2", name: "BLG CS2 4-Team Invitational", slug: "blg-cs2-4-team-invitational",
    mode: "team", starts: "2026-06-13T11:00:00Z", prize: null, fmtName: "Single elim · BO3", fmtKind: "single_elim",
    winnerTeam: null, winnerPlayer: null,
    location: "Online", entryFee: null, participants: 4, podium: [],
    desc: "Turneu-răspuns cu patru echipe care au ales corectitudinea după incidentul de la MPL x Ultra x Razer. Semifinale BO3 (11:00), finala mică & mare BO5 (15:00), totul live.",
  },
  {
    gameSlug: "eafc26", name: "BLG EA FC 26 — World Cup Edition (1v1)", slug: "blg-ea-fc-26-world-cup",
    mode: "solo", starts: "2026-06-27T12:30:00Z", prize: null, fmtName: "Group + KO", fmtKind: "groups_ko",
    winnerTeam: null, winnerPlayer: "Blanaru Rareș",
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: "150 lei", participants: 27,
    podium: [
      { place: 1, name: "Blanaru Rareș (iRares)", detail: "Finala 4–3" },
      { place: 2, name: "Bulat Mihai (mbullat7)" },
      { place: 3, name: "Alex Armașu", detail: "Locul 3, 5–1" },
    ],
    desc: "Ediția World Cup, 1v1 pe Kick-Off cu OVR Mode 95. Fiecare jucător a primit o naționala aleatoriu la extragere. 27 de participanți, grupe BO1 + play-off.",
    recap: "BLG EA FC 26 — World Cup Edition a adunat 27 de jucători la iziPlay Gaming Club. Faza grupelor s-a jucat în BO1, iar primii clasați au avansat într-un play-off eliminatoriu de 16.\n\nBlanaru Rareș (iRares) a fost forța turneului: 16–2 în optimi cu Chiriac Cristian, 12–2 în sferturi cu Stângaciu Adrian și 4–0 în semifinală cu Catrinici Daniel — fără un meci pierdut pe drumul spre finală.\n\nFinala a fost singurul test real. Bulat Mihai (mbullat7), venit după un 8–2 cu Pocaznoi și un 5–3 cu Alex Armașu, l-a împins pe Rareș până la ultima repriză, dar campionul a închis 4–3. În finala mică, Alex Armașu s-a impus categoric, 5–1 cu Catrinici Daniel, pentru locul 3.",
    bracketData: {
      rounds: [
        { label: "Optimi", matches: [
          { a: "Pocaznoi Vladimir", b: "Sochirca Artiom", sa: 5, sb: 2 },
          { a: "Bulat Mihai", b: "Viorel Harghel", sa: 10, sb: 2 },
          { a: "Alex Armașu", b: "Stratu Andrei", sa: 3, sb: 2 },
          { a: "Grajdieru Adrian", b: "Alex Capris", sa: 1, sb: 4 },
          { a: "Blanaru Rareș", b: "Chiriac Cristian", sa: 16, sb: 2 },
          { a: "Stângaciu Adrian", b: "Ciocîrlan Dan Sorin", sa: 13, sb: 4 },
          { a: "Balaur Victor", b: "Bahov Ivan", sa: 6, sb: 3 },
          { a: "Catrinici Daniel", b: "Macovei Alexandru", sa: 7, sb: 0 },
        ] },
        { label: "Sferturi", matches: [
          { a: "Pocaznoi Vladimir", b: "Bulat Mihai", sa: 2, sb: 8 },
          { a: "Alex Armașu", b: "Alex Capris", sa: 3, sb: 0 },
          { a: "Blanaru Rareș", b: "Stângaciu Adrian", sa: 12, sb: 2 },
          { a: "Balaur Victor", b: "Catrinici Daniel", sa: 6, sb: 9 },
        ] },
        { label: "Semifinale", matches: [
          { a: "Bulat Mihai", b: "Alex Armașu", sa: 5, sb: 3 },
          { a: "Blanaru Rareș", b: "Catrinici Daniel", sa: 4, sb: 0 },
        ] },
        { label: "Finala mică", matches: [
          { a: "Catrinici Daniel", b: "Alex Armașu", sa: 1, sb: 5 },
        ] },
        { label: "Finală", matches: [
          { a: "Bulat Mihai", b: "Blanaru Rareș", sa: 3, sb: 4 },
        ] },
      ],
    },
  },
];

async function main() {
  // idempotent reset (order respects FKs)
  await db.delete(playerRankingPoints);
  await db.delete(tournamentEntries);
  await db.delete(tournaments);
  await db.delete(tournamentFormats);
  await db.delete(teamMembers);
  await db.delete(teams);
  await db.delete(players);
  await db.delete(partners);
  await db.delete(games);

  await db.insert(partners).values(PARTNER_ROWS.map((p) => ({ ...p })));

  const gameRows = await db.insert(games).values(GAME_ROWS.map((g) => ({ ...g }))).returning();
  const gameId = (slug: string) => gameRows.find((g) => g.slug === slug)!.id;

  // real teams + rosters
  const teamIdByName = new Map<string, number>();
  // CS2 rosters (OBLIVION/ALIVE) + BLG ESPORTS, each member with a FACEIT ELO snapshot.
  for (const t of [...TEAM_ROWS, BLG_ESPORTS]) {
    const [tm] = await db.insert(teams).values({ name: t.name, tag: t.tag }).returning();
    teamIdByName.set(t.name, tm.id);
    for (const name of t.members) {
      const snap = await faceitSnapshot(name);
      const [pl] = await db.insert(players).values({
        name, gamertag: name, country: "MD",
        faceitNickname: snap.faceitNickname, faceitElo: snap.elo, faceitSkillLevel: snap.level,
      }).returning();
      await db.insert(teamMembers).values({ teamId: tm.id, playerId: pl.id });
    }
  }

  // formats: unique by (name, kind) across all tournaments
  const fmtSeen = new Map<string, { name: string; kind: typeof ACTIVE[number]["fmtKind"] }>();
  for (const t of [...ACTIVE, ...PAST]) fmtSeen.set(`${t.fmtName}|${t.fmtKind}`, { name: t.fmtName, kind: t.fmtKind });
  const fmtRows = fmtSeen.size
    ? await db.insert(tournamentFormats).values([...fmtSeen.values()].map((f) => ({ name: f.name, kind: f.kind, params: {} }))).returning()
    : [];
  const fmtId = (name: string, kind: string) => fmtRows.find((f) => f.name === name && f.kind === kind)!.id;

  if (ACTIVE.length) {
    await db.insert(tournaments).values(ACTIVE.map((t) => ({
      gameId: gameId(t.gameSlug), name: t.name, slug: t.slug, description: t.desc,
      startsAt: t.starts ? new Date(t.starts) : null, prize: t.prize, maxSlots: t.max,
      status: t.status, mode: t.mode, formatId: fmtId(t.fmtName, t.fmtKind),
    })));
  }

  for (const p of PAST) {
    // winner reference: prefer a real seeded team, else create a solo player if named
    const winnerTeamId: number | null = p.winnerTeam ? teamIdByName.get(p.winnerTeam) ?? null : null;
    let winnerPlayerId: number | null = null;
    if (!winnerTeamId && p.winnerPlayer) {
      const [pl] = await db.insert(players).values({ name: p.winnerPlayer }).returning();
      winnerPlayerId = pl.id;
    }
    await db.insert(tournaments).values({
      gameId: gameId(p.gameSlug), name: p.name, slug: p.slug, description: p.desc,
      startsAt: new Date(p.starts), prize: p.prize, maxSlots: null,
      status: "past", mode: p.mode, formatId: fmtId(p.fmtName, p.fmtKind),
      winnerPlayerId, winnerTeamId,
      location: p.location, entryFee: p.entryFee, participants: p.participants,
      podium: p.podium,
      recap: p.recap ?? null, bracketData: p.bracketData ?? null, gallery: p.gallery ?? [],
    });
  }

  // Award CS2 BLG points from CS2 Cup #1 podium (team placements → all members),
  // so the BLG Index has real CS2 content.
  const cs2GameId = gameId("cs2");
  const cup1 = (await db.select().from(tournaments).where(eq(tournaments.slug, "blg-cs2-cup-1")))[0];
  if (cup1) {
    const cup1Field = 2; // teams that placed; keeps size factor modest
    const cup1Podium = [
      { team: "OBLIVION", place: 1 },
      { team: "ALIVE", place: 2 },
    ];
    for (const row of cup1Podium) {
      const tid = teamIdByName.get(row.team);
      if (!tid) continue;
      const members = await db.select({ playerId: teamMembers.playerId }).from(teamMembers).where(eq(teamMembers.teamId, tid));
      const points = awardForPlacement(row.place, cup1Field);
      for (const m of members) {
        await db.insert(playerRankingPoints).values({
          playerId: m.playerId, tournamentId: cup1.id, gameId: cs2GameId, points, placement: row.place,
        });
      }
    }
  }

  console.log("Seed complete.");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
