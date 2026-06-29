# Real Discord Content + Tournament Details + BLG Index — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Populate BLG Hub with real Discord-sourced content (tournaments, winners, team, recaps), add a `/turnee/[slug]` detail page and `/blog/[slug]` route, and a combined "BLG Index" ranking (BLG points + FACEIT ELO).

**Architecture:** Data lives in Neon via Drizzle; we add 5 columns to `tournaments` (migration 0008), enrich `seed.ts`, and reseed. New read queries feed two new server-component pages. Static `team.ts`/`data.ts` hold roster + recaps. A pure `eloBonus` helper + a scoped aggregate query produce the BLG Index, rendered by a new compact component.

**Tech Stack:** Next.js 16.2.6 (App Router, RSC), React 19, Drizzle ORM 0.45 + drizzle-kit 0.31 (Neon serverless), Vitest, TypeScript, FACEIT Data API v4.

## Global Constraints

- **Next.js 16 is non-standard** — before writing any Next.js code, read the relevant guide under `node_modules/next/dist/docs/`. Heed deprecation notices. (per `AGENTS.md`)
- **Data path:** edit `seed.ts` / static files, then `pnpm db:generate` → `pnpm db:migrate` → `pnpm db:seed`. No ad-hoc direct writes to live DB.
- **No fabricated stats for real people.** Real FACEIT numbers or role/status text only.
- **Copyright:** recaps quote at most one short fragment (<15 words) per source, attributed.
- All new pages use `export const dynamic = "force-dynamic";` (match existing page convention).
- Romanian UI copy, matching existing tone.
- Commit after every task. End commit messages with the `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` trailer.

## File Structure

- `src/app/lib/db/schema.ts` — add tournament columns + `PodiumEntry` type.
- `drizzle/0008_*.sql` — generated migration (do not hand-write).
- `src/app/lib/ranking/points.ts` — add `eloBonus(elo)`.
- `src/app/lib/ranking/points.test.ts` — add `eloBonus` tests.
- `src/app/lib/db/queries/ranking.ts` — add `getBlgIndexRanking`.
- `src/app/lib/db/queries/tournaments.ts` — add `getTournamentDetail`.
- `src/app/lib/db/queries/live.ts` — add `getBracketForTournament`.
- `src/app/lib/db/seed.ts` — enrich data + FACEIT snapshot + podium points.
- `src/app/turnee/[slug]/page.tsx` — new detail page.
- `src/app/turnee/page.tsx`, `src/app/components/Tournaments.tsx` — link cards to detail.
- `src/app/lib/team.ts`, `src/app/components/TeamReveal.tsx` — real roster.
- `src/app/lib/data.ts` — real recaps (+ `body`).
- `src/app/blog/[slug]/page.tsx` — new recap page.
- `src/app/components/BlgIndex.tsx` — new ranking component.
- `src/app/clasament/page.tsx` — mount BLG Index.
- `public/tournaments/*` — best-effort posters.

---

### Task 1: Migration 0008 — tournament detail columns

**Files:**
- Modify: `src/app/lib/db/schema.ts`
- Create: `drizzle/0008_*.sql` (generated)

**Interfaces:**
- Produces: `tournaments.location`, `.imageUrl`, `.entryFee`, `.participants`, `.podium`; exported `type PodiumEntry = { place: number; name: string; detail?: string }`.

- [ ] **Step 1: Read the Next/Drizzle context**

Skim `node_modules/next/dist/docs/` for any DB/server note, and confirm jsonb `$type` usage in existing `registrations.roster` (already typed via `RosterPlayer[]` cast in `Registration`). No code yet.

- [ ] **Step 2: Add the type + columns to `schema.ts`**

Add near the other exported types (top of file, after imports is fine):

```typescript
export type PodiumEntry = { place: number; name: string; detail?: string };
```

Inside `export const tournaments = pgTable("tournaments", { ... })`, add these fields right after `faceitGameKey`:

```typescript
  location: text("location"),
  imageUrl: text("image_url"),
  entryFee: text("entry_fee"),
  participants: integer("participants"),
  podium: jsonb("podium").$type<PodiumEntry[]>().notNull().default([]),
```

(`text`, `integer`, `jsonb` are already imported at the top of the file.)

- [ ] **Step 3: Generate the migration**

Run: `pnpm db:generate`
Expected: a new `drizzle/0008_<random>.sql` is created adding 5 columns; `drizzle/meta/_journal.json` gains an `idx: 8` entry. No errors.

- [ ] **Step 4: Apply to Neon**

Run: `pnpm db:migrate`
Expected: `[✓] migrations applied` (or equivalent success). No errors.

- [ ] **Step 5: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: PASS (no type errors).

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/db/schema.ts drizzle/0008_*.sql drizzle/meta
git commit -m "feat(db): tournament detail columns (location, image, entry, participants, podium)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: `eloBonus` + BLG Index ranking query

**Files:**
- Modify: `src/app/lib/ranking/points.ts`
- Modify: `src/app/lib/ranking/points.test.ts`
- Modify: `src/app/lib/db/queries/ranking.ts`

**Interfaces:**
- Produces: `eloBonus(elo: number): number`; `getBlgIndexRanking(gameSlug?: string, limit?: number): Promise<BlgIndexRow[]>` where
  ```typescript
  type BlgIndexRow = {
    rank: number; playerId: number; name: string; gamertag: string | null;
    country: string | null; faceitElo: number; faceitSkillLevel: number | null;
    totalPoints: number; events: number; index: number;
  };
  ```

- [ ] **Step 1: Write failing tests for `eloBonus` in `points.test.ts`**

Add to the existing test file (keep existing imports; add `eloBonus` to the import from `./points`):

```typescript
import { describe, it, expect } from "vitest";
import { eloBonus } from "./points";

describe("eloBonus", () => {
  it("returns 0 for zero/negative elo", () => {
    expect(eloBonus(0)).toBe(0);
    expect(eloBonus(-50)).toBe(0);
  });
  it("scales elo by 1/40, rounded", () => {
    expect(eloBonus(1000)).toBe(25);
    expect(eloBonus(2000)).toBe(50);
    expect(eloBonus(1234)).toBe(31); // round(30.85)
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

Run: `pnpm exec vitest run src/app/lib/ranking/points.test.ts`
Expected: FAIL — `eloBonus is not a function` / no export named `eloBonus`.

- [ ] **Step 3: Implement `eloBonus` in `points.ts`**

Append to `src/app/lib/ranking/points.ts`:

```typescript
/** FACEIT ELO contribution to the combined BLG Index. ELO/40, floored at 0. */
export function eloBonus(elo: number): number {
  if (!Number.isFinite(elo) || elo <= 0) return 0;
  return Math.round(elo / 40);
}
```

- [ ] **Step 4: Run test, verify it passes**

Run: `pnpm exec vitest run src/app/lib/ranking/points.test.ts`
Expected: PASS.

- [ ] **Step 5: Add `getBlgIndexRanking` to `queries/ranking.ts`**

Add the type + function (reuse existing imports; add `and`, `isNotNull` to the `drizzle-orm` import — `eq, sql, desc` already imported, add `and, isNotNull`):

```typescript
import { eloBonus } from "../../ranking/points";

export type BlgIndexRow = {
  rank: number;
  playerId: number;
  name: string;
  gamertag: string | null;
  country: string | null;
  faceitElo: number;
  faceitSkillLevel: number | null;
  totalPoints: number;
  events: number;
  index: number;
};

/**
 * Combined ladder for players who BOTH played a BLG tournament (in `gameSlug`)
 * AND have a cached FACEIT ELO. index = sum(BLG points) + eloBonus(elo).
 */
export async function getBlgIndexRanking(
  gameSlug = "cs2",
  limit = 10,
): Promise<BlgIndexRow[]> {
  const totalPoints = sql<number>`coalesce(sum(${playerRankingPoints.points}), 0)`.mapWith(Number);
  const events = sql<number>`count(distinct ${playerRankingPoints.tournamentId})`.mapWith(Number);

  const rows = await db
    .select({
      playerId: players.id,
      name: players.name,
      gamertag: players.gamertag,
      country: players.country,
      faceitElo: players.faceitElo,
      faceitSkillLevel: players.faceitSkillLevel,
      totalPoints,
      events,
    })
    .from(playerRankingPoints)
    .innerJoin(players, eq(playerRankingPoints.playerId, players.id))
    .innerJoin(games, eq(playerRankingPoints.gameId, games.id))
    .where(and(eq(games.slug, gameSlug), isNotNull(players.faceitElo)))
    .groupBy(players.id);

  return rows
    .map((r) => {
      const elo = r.faceitElo ?? 0;
      return { ...r, faceitElo: elo, index: r.totalPoints + eloBonus(elo) };
    })
    .sort((a, b) => b.index - a.index || b.totalPoints - a.totalPoints)
    .slice(0, limit)
    .map((r, i) => ({ rank: i + 1, ...r }));
}
```

- [ ] **Step 6: Typecheck + full test run**

Run: `pnpm exec tsc --noEmit && pnpm test`
Expected: PASS (tsc clean, all vitest tests green).

- [ ] **Step 7: Commit**

```bash
git add src/app/lib/ranking/points.ts src/app/lib/ranking/points.test.ts src/app/lib/db/queries/ranking.ts
git commit -m "feat(ranking): eloBonus + getBlgIndexRanking (BLG points + FACEIT ELO)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: Seed enrichment — real tournaments, podiums, FACEIT snapshots, points

**Files:**
- Modify: `src/app/lib/db/seed.ts`

**Interfaces:**
- Consumes: `awardForPlacement` from `../../ranking/points`, `getPlayerByNickname` from `../faceit/client`.
- Produces: a reseeded DB where past tournaments carry `location/entryFee/participants/podium/winner`, CS2 rosters have `faceitElo/faceitSkillLevel`, and `playerRankingPoints` has rows for known podiums.

- [ ] **Step 1: Add FACEIT snapshot helper + roster nicknames to `seed.ts`**

At the top of `seed.ts`, add imports:

```typescript
import { awardForPlacement } from "../../ranking/points";
import { getPlayerByNickname } from "../faceit/client";
import { eq } from "drizzle-orm";
```

Add a real BLG ESPORTS roster constant (CS2). These nicknames double as FACEIT lookups; unresolved ones simply get a null ELO:

```typescript
// BLG ESPORTS — CS2 roster (per #anunturi MPL qualifier post).
const BLG_ESPORTS = {
  name: "BLG ESPORTS", tag: "BLG",
  members: ["Haru-22", "DARK_lin4k", "Abraham27", "Baki", "Diss-OcciO", "Khiuks"],
};
```

Add a helper that fetches a CS2 ELO snapshot (best-effort, never throws):

```typescript
async function faceitSnapshot(nickname: string): Promise<{ elo: number | null; level: number | null; faceitNickname: string | null }> {
  const p = await getPlayerByNickname(nickname);
  const g = p?.games?.["cs2"];
  return {
    elo: g?.faceit_elo ?? null,
    level: g?.skill_level ?? null,
    faceitNickname: p?.nickname ?? null,
  };
}
```

- [ ] **Step 2: Enrich the two EA FC tournaments + add the two CS2 events in the `PAST` array**

Replace the EA FC 2v2 and World Cup entries and add the two CS2 events. Extend each affected `PAST` object with the new optional fields. Edit the `PAST` array so the EA FC and new CS2 entries read:

```typescript
  {
    gameSlug: "eafc26", name: "BLG EA FC 26 DUO Summer Cup", slug: "blg-ea-fc-26-duo-summer-cup",
    mode: "team" as const, starts: "2026-05-30T11:00:00Z", prize: "5 000 lei", fmtName: "Group + KO", fmtKind: "groups_ko" as const,
    winnerTeam: null, winnerPlayer: null,
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: "250 lei / echipă", participants: 24,
    podium: [
      { place: 1, name: "mbullat7 & Britman" },
      { place: 2, name: "iRares & Victor Cebanov" },
    ],
    desc: "Turneu 2v2 EA FC 26 la iziPlay, format grupe + play-off, cu regula One-Time Use (fiecare echipă folosită o singură dată). Fond premii 5 000 lei.",
  },
  {
    gameSlug: "eafc26", name: "BLG EA FC 26 — World Cup Edition (1v1)", slug: "blg-ea-fc-26-world-cup",
    mode: "solo" as const, starts: "2026-06-27T12:30:00Z", prize: "—", fmtName: "Group + KO", fmtKind: "groups_ko" as const,
    winnerTeam: null, winnerPlayer: "Blanaru Rareș",
    location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: "150 lei", participants: 27,
    podium: [
      { place: 1, name: "Blanaru Rareș (iRares)", detail: "Finala 4–3" },
      { place: 2, name: "Bulat Mihai (mbullat7)" },
      { place: 3, name: "Alex Armașu", detail: "Locul 3, 5–1" },
    ],
    desc: "Ediția World Cup, 1v1 pe Kick-Off cu OVR Mode 95. Fiecare jucător a primit o naționala aleatoriu la extragere. 27 de participanți, grupe BO1 + play-off.",
  },
  {
    gameSlug: "cs2", name: "BLG CS2 1v1 CUP", slug: "blg-cs2-1v1-cup",
    mode: "solo" as const, starts: "2026-05-09T14:00:00Z", prize: "5 000 lei", fmtName: "Single elim", fmtKind: "single_elim" as const,
    winnerTeam: null, winnerPlayer: null,
    location: "Online — FACEIT", entryFee: "150 lei", participants: null,
    podium: [],
    desc: "Primul turneu CS2 1v1 100% online al BLG Hub, găzduit pe FACEIT și deschis tuturor jucătorilor din Moldova. Fond premii 5 000 lei.",
  },
  {
    gameSlug: "cs2", name: "BLG CS2 4-Team Invitational", slug: "blg-cs2-4-team-invitational",
    mode: "team" as const, starts: "2026-06-13T11:00:00Z", prize: "—", fmtName: "Single elim · BO3", fmtKind: "single_elim" as const,
    winnerTeam: null, winnerPlayer: null,
    location: "Online", entryFee: null, participants: 4,
    podium: [],
    desc: "Turneu-răspuns cu patru echipe care au ales corectitudinea după incidentul de la MPL x Ultra x Razer. Semifinale BO3 (11:00), finala mică & mare BO5 (15:00), totul live.",
  },
```

Then update the `PAST` array's TypeScript element type (the inline object literal type currently inferred) — change `const PAST = [` to an explicitly typed array so the new fields are allowed. Add above `const PAST`:

```typescript
type PastRow = {
  gameSlug: string; name: string; slug: string; mode: "team" | "solo";
  starts: string; prize: string | null; fmtName: string;
  fmtKind: "single_elim" | "double_elim" | "groups_ko" | "br_points";
  winnerTeam: string | null; winnerPlayer: string | null;
  location: string | null; entryFee: string | null; participants: number | null;
  podium: { place: number; name: string; detail?: string }[];
  desc: string;
};
```

and change the declaration to `const PAST: PastRow[] = [`. Add `location/entryFee/participants/podium` to the **other** existing PAST rows (Clash Royale, CS2 Cup #1, UFC) with sensible values from their existing `desc` (e.g. CS2 Cup #1: `location: "iziPlay Gaming Club, Str. Independenței 21", entryFee: null, participants: null, podium: [{ place: 1, name: "OBLIVION" }, { place: 2, name: "ALIVE" }]`). For the others set `location` from desc where stated, `entryFee`/`participants` `null`, `podium: []`.

- [ ] **Step 3: Persist the new tournament columns in the PAST insert loop**

In `main()`, the `for (const p of PAST)` loop builds the insert. Update the `db.insert(tournaments).values({...})` call to include the new columns:

```typescript
    await db.insert(tournaments).values({
      gameId: gameId(p.gameSlug), name: p.name, slug: p.slug, description: p.desc,
      startsAt: new Date(p.starts), prize: p.prize, maxSlots: null,
      status: "past", mode: p.mode, formatId: fmtId(p.fmtName, p.fmtKind),
      winnerPlayerId, winnerTeamId,
      location: p.location, entryFee: p.entryFee, participants: p.participants,
      podium: p.podium,
    });
```

- [ ] **Step 4: Add BLG ESPORTS team + FACEIT snapshots for CS2 rosters**

In `main()`, after the existing `TEAM_ROWS` seeding loop, add BLG ESPORTS and snapshot ELO for all CS2 roster players. Replace the existing roster loop body so each inserted player also gets a FACEIT snapshot. Concretely, after the `for (const t of TEAM_ROWS)` block, add:

```typescript
  // BLG ESPORTS roster + FACEIT ELO snapshots for all CS2 players.
  const [blgTeam] = await db.insert(teams).values({ name: BLG_ESPORTS.name, tag: BLG_ESPORTS.tag }).returning();
  teamIdByName.set(BLG_ESPORTS.name, blgTeam.id);
  for (const nick of BLG_ESPORTS.members) {
    const snap = await faceitSnapshot(nick);
    const [pl] = await db.insert(players).values({
      name: nick, gamertag: nick, country: "MD",
      faceitNickname: snap.faceitNickname, faceitElo: snap.elo, faceitSkillLevel: snap.level,
    }).returning();
    await db.insert(teamMembers).values({ teamId: blgTeam.id, playerId: pl.id });
  }

  // Backfill FACEIT ELO onto the CS2 cup roster players (OBLIVION/ALIVE).
  const cs2Teams = TEAM_ROWS.map((t) => t.name);
  for (const t of TEAM_ROWS) {
    if (!cs2Teams.includes(t.name)) continue;
    const tid = teamIdByName.get(t.name)!;
    const memberRows = await db.select({ playerId: teamMembers.playerId }).from(teamMembers).where(eq(teamMembers.teamId, tid));
    const memberPlayers = await db.select().from(players);
    for (const m of memberRows) {
      const pl = memberPlayers.find((p) => p.id === m.playerId);
      if (!pl) continue;
      const snap = await faceitSnapshot(pl.name);
      if (snap.elo != null) {
        await db.update(players).set({ faceitNickname: snap.faceitNickname, faceitElo: snap.elo, faceitSkillLevel: snap.level }).where(eq(players.id, pl.id));
      }
    }
  }
```

- [ ] **Step 5: Award BLG ranking points from known podiums**

At the end of `main()` (before `console.log("Seed complete.")`), award points so the BLG Index has CS2 content. CS2 Cup #1 podium (OBLIVION 🥇, ALIVE 🥈) → every member gets `awardForPlacement(place, fieldSize)`:

```typescript
  // Award CS2 BLG points from CS2 Cup #1 podium (team placements → all members).
  const cs2GameId = gameId("cs2");
  const cup1 = (await db.select().from(tournaments).where(eq(tournaments.slug, "blg-cs2-cup-1")))[0];
  if (cup1) {
    const cup1Field = 2; // teams that placed; size factor stays modest
    const cup1Podium: { team: string; place: number }[] = [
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
```

Note: the existing reset block already `db.delete(playerRankingPoints)` at the top, so this is idempotent across reseeds.

- [ ] **Step 6: Run the seed against Neon**

Run: `pnpm db:seed`
Expected: `Seed complete.` with no errors. (FACEIT lookups are best-effort; missing ones log nothing and store null ELO.)

- [ ] **Step 7: Verify enriched data landed**

Run: `pnpm exec tsx --env-file=.env.local -e "import('./src/app/lib/db/queries/ranking.ts').then(async m=>{console.log(await m.getBlgIndexRanking('cs2',10)); process.exit(0)})"`
Expected: an array of CS2 players with `index` values (non-empty if any roster ELO resolved). If empty, that's acceptable (ELO unresolved) — note it; the component handles the empty case in Task 8.

- [ ] **Step 8: Typecheck + commit**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

```bash
git add src/app/lib/db/seed.ts
git commit -m "feat(seed): real tournaments, podiums, BLG ESPORTS roster, FACEIT snapshots, CS2 points

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: Tournament detail query + `/turnee/[slug]` page + card links

**Files:**
- Modify: `src/app/lib/db/queries/tournaments.ts`
- Modify: `src/app/lib/db/queries/live.ts`
- Create: `src/app/turnee/[slug]/page.tsx`
- Modify: `src/app/turnee/page.tsx`
- Modify: `src/app/components/Tournaments.tsx`

**Interfaces:**
- Produces: `getTournamentDetail(slug: string): Promise<TournamentDetailView | undefined>`; `getBracketForTournament(tournamentId: number): Promise<PublicBracketBundle | undefined>`. `TournamentDetailView`:
  ```typescript
  type TournamentDetailView = {
    id: number; gameSlug: string; name: string; slug: string; description: string | null;
    startsAt: Date | null; prize: string | null; maxSlots: number | null;
    status: "open" | "closing" | "full" | "past"; mode: "team" | "solo";
    format: string | null; location: string | null; imageUrl: string | null;
    entryFee: string | null; participants: number | null;
    podium: { place: number; name: string; detail?: string }[];
    winner: string | null;
  };
  ```

- [ ] **Step 1: Read Next 16 dynamic-route docs**

Read `node_modules/next/dist/docs/` for the App Router dynamic-segment / `params` guide (Next 16 `params` is a Promise — confirm the exact `await params` signature before writing the page).

- [ ] **Step 2: Add `getTournamentDetail` to `queries/tournaments.ts`**

Add `PodiumEntry` to the schema import (`import { ..., type Tournament, type PodiumEntry } from "../schema";`) and append:

```typescript
export type TournamentDetailView = {
  id: number; gameSlug: string; name: string; slug: string; description: string | null;
  startsAt: Date | null; prize: string | null; maxSlots: number | null;
  status: "open" | "closing" | "full" | "past"; mode: "team" | "solo";
  format: string | null; location: string | null; imageUrl: string | null;
  entryFee: string | null; participants: number | null;
  podium: PodiumEntry[]; winner: string | null;
};

export async function getTournamentDetail(slug: string): Promise<TournamentDetailView | undefined> {
  const [row] = await db
    .select({
      id: tournaments.id, gameSlug: games.slug, name: tournaments.name, slug: tournaments.slug,
      description: tournaments.description, startsAt: tournaments.startsAt, prize: tournaments.prize,
      maxSlots: tournaments.maxSlots, status: tournaments.status, mode: tournaments.mode,
      format: tournamentFormats.name, location: tournaments.location, imageUrl: tournaments.imageUrl,
      entryFee: tournaments.entryFee, participants: tournaments.participants, podium: tournaments.podium,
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
  return { ...rest, podium: rest.podium ?? [], winner: winnerPlayer ?? winnerTeam ?? null };
}
```

- [ ] **Step 3: Add `getBracketForTournament` to `queries/live.ts`**

Append (reuses `groupPublicBracket`, no status filter; returns the single bundle or undefined):

```typescript
export async function getBracketForTournament(tournamentId: number): Promise<PublicBracketBundle | undefined> {
  const rows = await db
    .select({
      tournamentId: matches.tournamentId, game: games.slug, title: tournaments.name,
      format: tournamentFormats.name, round: matches.round, roundLabel: matches.roundLabel,
      position: matches.position, status: matches.status, slot: matchParticipants.slot,
      score: matchParticipants.score, playerName: players.name, teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(matches.tournamentId, tournamentId))
    .orderBy(asc(matches.sortOrder));
  if (rows.length === 0) return undefined;
  const mapped: PublicBracketRow[] = rows.map((r) => ({
    tournamentId: r.tournamentId, game: r.game, title: r.title, format: r.format ?? "",
    round: r.round, roundLabel: r.roundLabel, position: r.position, status: r.status,
    slot: r.slot, name: r.playerName ?? r.teamName ?? null, score: r.score,
  }));
  return groupPublicBracket(mapped)[0];
}
```

(`asc` is already imported in `live.ts`.)

- [ ] **Step 4: Create `src/app/turnee/[slug]/page.tsx`**

Full file (confirm the `params` Promise signature against the Next 16 doc from Step 1; the below uses the Next 16 `params: Promise<...>` form):

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";
import { getTournamentDetail } from "../../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  return { title: tn ? `${tn.name} — BLG Hub` : "Turneu — BLG Hub" };
}

const PLACE_MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default async function TournamentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  if (!tn) notFound();

  const GAMES = await getGamesMap();
  const g = GAMES[tn.gameSlug];
  const heroBg = tn.imageUrl ? `url(${tn.imageUrl})` : gameArt(g, "banner");
  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const dateStr = tn.startsAt
    ? tn.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";
  const isOpen = tn.status === "open" || tn.status === "closing";

  const meta: { k: string; v: string }[] = [
    { k: "Start", v: dateStr },
    { k: "Locație", v: tn.location ?? "—" },
    { k: "Fond premii", v: tn.prize ?? "—" },
    { k: "Taxă", v: tn.entryFee ?? "—" },
    { k: "Format", v: tn.format ?? "—" },
    { k: tn.participants != null ? "Participanți" : "Locuri", v: tn.participants != null ? String(tn.participants) : (tn.maxSlots ? `Max ${tn.maxSlots} ${unit}` : "—") },
  ];

  return (
    <>
      <section className="page-hero td-hero" style={{ ["--card-tint" as string]: g?.tint } as React.CSSProperties}>
        <div className="td-hero-art" style={{ backgroundImage: heroBg }} aria-hidden />
        <div className="arena-grid" />
        <div className="td-hero-inner">
          <Link href="/turnee" className="ls-ghost-btn td-back">← Toate turneele</Link>
          <span className="tnt-game-tag">{g?.short ?? tn.gameSlug} · {tn.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
          <h1>{tn.name}</h1>
          {tn.description && <p className="td-desc">{tn.description}</p>}
        </div>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="td-meta-grid">
            {meta.map((m) => (
              <div className="td-meta" key={m.k}>
                <span className="k">{m.k}</span>
                <span className="v">{m.v}</span>
              </div>
            ))}
          </div>

          {tn.podium.length > 0 && (
            <div className="td-podium">
              <h2 className="ls-title">Podium</h2>
              <div className="td-podium-rows">
                {tn.podium.slice().sort((a, b) => a.place - b.place).map((p) => (
                  <div className="td-podium-row" key={p.place}>
                    <span className="td-medal">{PLACE_MEDAL[p.place] ?? `#${p.place}`}</span>
                    <span className="td-podium-name">{p.name}</span>
                    {p.detail && <span className="td-podium-detail">{p.detail}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {isOpen && (
            <Link href="/inregistrare" className="btn-primary td-cta">
              Înscrie-te<span className="arrow">→</span>
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
```

(No bespoke CSS class is required to be defined for the page to function — these classes degrade gracefully; reuse of `page-hero`, `ls-wrap`, `ls-section`, `tnt-game-tag`, `btn-primary` matches existing styling. New `td-*` classes are optional polish handled in Task 9 if time allows.)

- [ ] **Step 5: Link cards to the detail page**

In `src/app/turnee/page.tsx`, wrap the active-grid card so the poster/name links to the detail page. Change the `<article ...>` opening for active tournaments to keep the existing "Înscrie-te" CTA but make the card title a link. Minimal change: replace the `<div className="tnt-name">{tn.name}</div>` line with:

```tsx
                    <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
```

And in the **past** table, make each row name a link — replace the name `<span>` (line with `fontFamily: "var(--font-display)"`) with:

```tsx
                  <Link href={`/turnee/${p.slug}`} className="lb-name-link" style={{ fontFamily: "var(--font-display)", fontSize: 16, textTransform: "uppercase" }}>{p.name}</Link>
```

In `src/app/components/Tournaments.tsx`, replace the `<div className="tnt-name">{tn.name}</div>` line with:

```tsx
              <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
```

(`Link` is already imported in both files.)

- [ ] **Step 6: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 7: Verify in preview**

Start the dev server (preview_start), navigate to `/turnee`, click a past tournament name → `/turnee/blg-ea-fc-26-world-cup`, confirm podium (🥇 Blanaru Rareș … 🥈 Bulat Mihai … 🥉 Alex Armașu) and meta render. Capture a screenshot. Fix any runtime/console error before committing.

- [ ] **Step 8: Commit**

```bash
git add src/app/lib/db/queries/tournaments.ts src/app/lib/db/queries/live.ts src/app/turnee
git commit -m "feat(turnee): /turnee/[slug] detail page with podium + linked cards

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: Real team roster

**Files:**
- Modify: `src/app/lib/team.ts`
- Modify: `src/app/components/TeamReveal.tsx`

**Interfaces:**
- Consumes: nothing new. `TEAM: Player[]` shape unchanged, but `stats` may be empty and a new optional `status?: string` is added.
- Produces: `Player` type gains `status?: string`.

- [ ] **Step 1: Replace the roster in `team.ts`**

Add `status?: string;` to the `Player` type. Replace the `TEAM` array with the real BLG ESPORTS roster. No fabricated K/D — `stats` is `[]`, `status` carries role/standing. Real FACEIT numbers are not hardcoded here (they live in the DB ranking); the card shows role + status:

```typescript
export type Player = {
  id: string;
  handle: string;
  name: string;
  role: string;
  game: string;
  initials: string;
  accent: string;
  status?: string;
  stats: PlayerStat[];
};

export const TEAM: Player[] = [
  { id: "haru", handle: "Haru-22", name: "Haru-22", role: "Rifler", game: "CS2", initials: "HA", accent: "#7B2CFF", status: "Roster principal", stats: [] },
  { id: "darklin4k", handle: "DARK_lin4k", name: "DARK_lin4k", role: "AWPer", game: "CS2", initials: "DL", accent: "#5B8CFF", status: "Roster principal", stats: [] },
  { id: "abraham27", handle: "Abraham27", name: "Abraham27", role: "Entry", game: "CS2", initials: "AB", accent: "#FF5BA0", status: "Roster principal", stats: [] },
  { id: "baki", handle: "Baki", name: "Baki", role: "Support", game: "CS2", initials: "BA", accent: "#3FD08A", status: "Roster principal", stats: [] },
  { id: "dissoccio", handle: "Diss-OcciO", name: "Diss-OcciO", role: "Lurker", game: "CS2", initials: "DO", accent: "#FF8A3C", status: "Roster principal", stats: [] },
  { id: "khiuks", handle: "Khiuks", name: "Khiuks", role: "Founder", game: "CS2", initials: "KH", accent: "#C84BFF", status: "Substitute / Founder", stats: [] },
];
```

- [ ] **Step 2: Render `status` and tolerate empty `stats` in `TeamReveal.tsx`**

In the back face, replace the `<span className="flip-stats">...</span>` block with a conditional: show stat bars when present, else show the status line. Replace:

```tsx
          <span className="flip-stats">
            {p.stats.map((stat) => (
```
…through its closing `</span>` with:

```tsx
          {p.stats.length > 0 ? (
            <span className="flip-stats">
              {p.stats.map((stat) => (
                <span className="flip-stat" key={stat.label}>
                  <span className="flip-stat-top">
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                  </span>
                  <span className="flip-stat-bar" aria-hidden>
                    <i style={{ "--w": stat.meter } as CSSProperties} />
                  </span>
                </span>
              ))}
            </span>
          ) : (
            p.status && <span className="flip-status">{p.status}</span>
          )}
```

- [ ] **Step 3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Verify in preview**

Navigate to `/echipa`, confirm 6 cards (Haru-22 … Khiuks), flip one, confirm role + status show (no fake numbers). Screenshot.

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/team.ts src/app/components/TeamReveal.tsx
git commit -m "feat(echipa): real BLG ESPORTS roster, status line instead of fake stats

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 6: Real recaps + `/blog/[slug]` route

**Files:**
- Modify: `src/app/lib/data.ts`
- Create: `src/app/blog/[slug]/page.tsx`

**Interfaces:**
- Produces: each `POSTS` item gains `body: string[]` (paragraphs). `BlogPost` shape: `{ id, slug, gameId, image, date, read, title, excerpt, tag, body }`.

- [ ] **Step 1: Replace `POSTS` in `data.ts` with real recaps**

Replace the `POSTS` array. Game ids must match seeded slugs (`eafc26`, `cs2`). Each post gets a `body: string[]`. Keep it factual; ≤1 short quoted fragment per source:

```typescript
export const POSTS = [
  {
    id: 1, slug: "recap-ea-fc-world-cup", gameId: "eafc26", image: "/games/eafc26.jpg",
    date: "27 Iun 2026", read: "4 min", tag: "RECAP",
    title: "EA FC 26 World Cup Edition — Blanaru Rareș, campion 1v1",
    excerpt: "27 de participanți, naționale trase la sorți, OVR 95. iRares câștigă finala 4–3 cu Bulat Mihai.",
    body: [
      "Ediția World Cup a turneului EA FC 26 1v1 a adus 27 de participanți la iziPlay Gaming Club. Fiecare jucător a primit o naționala aleatoriu la extragere și a jucat cu ea pe tot parcursul turneului, pe Kick-Off cu setarea OVR Mode 95.",
      "S-a jucat pe grupe, apoi play-off până la finală. Blanaru Rareș (iRares) a avut un parcurs foarte bun și a câștigat finala 4–3 cu Bulat Mihai (mbullat7).",
      "Pe locul 2, Bulat Mihai — la un gol de încă un trofeu, detronat pentru prima dată după ce câștigase toate turneele EA FC organizate de BLG. Locul 3 a mers la Alex Armașu, învingător clar în meciul pentru bronz, 5–1.",
    ],
  },
  {
    id: 2, slug: "recap-ea-fc-duo-summer-cup", gameId: "eafc26", image: "/games/eafc26.jpg",
    date: "30 Mai 2026", read: "3 min", tag: "RECAP",
    title: "EA FC 26 DUO Summer Cup — mbullat7 & Britman, campionii 2v2",
    excerpt: "24 de echipe, regula One-Time Use, fond 5 000 lei la iziPlay.",
    body: [
      "Turneul de 2v2 EA FC 26 de la iziPlay a adunat 24 de echipe, în format grupe + play-off, cu regula specială One-Time Use: fiecare echipă putea fi folosită o singură dată pe tot parcursul evenimentului.",
      "Marii campioni au fost mbullat7 și Britman. Pe locul 2 s-au clasat iRares și Victor Cebanov.",
      "Mulțumiri comunității pentru atmosfera din sală și partenerilor care fac evenimentele posibile: iziPlay și FB Kits.",
    ],
  },
  {
    id: 3, slug: "blg-esports-mpl-playoff", gameId: "cs2", image: "/games/cs2.jpg",
    date: "30 Mai 2026", read: "5 min", tag: "ECHIPĂ",
    title: "BLG ESPORTS, calificare în play-off la MPL x Razer x Ultra",
    excerpt: "Patru victorii curate în runda a treia de calificări duc BLG ESPORTS în play-off.",
    body: [
      "După ce au ratat la limită calificarea în prima etapă, băieții de la BLG ESPORTS, susținuți de BLG Hub, s-au mobilizat pentru runda a treia de calificări și au obținut biletul pentru play-off.",
      "Drumul lor a fost o serie curată de patru victorii: 13–6 cu Yalovenskie, 13–11 cu Madness Team, 13–9 cu IZI x BLG și 13–6 cu Clash Royale.",
      "Roster: Haru-22, DARK_lin4k, Abraham27, Baki, Diss-OcciO și Khiuks (substitute).",
    ],
  },
  {
    id: 4, slug: "comunicat-mpl-retragere", gameId: "cs2", image: "/games/cs2.jpg",
    date: "06 Iun 2026", read: "4 min", tag: "COMUNICAT",
    title: "Comunicat: retragerea din MPL x Ultra x Razer și turneul-răspuns",
    excerpt: "După un caz de match-fixing nerezolvat, patru echipe se retrag și organizează propriul turneu corect.",
    body: [
      "În urma evenimentelor de la turneul MPL x Ultra x Razer, echipele BLG ESPORTS, Immortals, Wenzo și 400kg au anunțat retragerea comună din competiție.",
      "Motivul: o echipă implicată într-un caz de match-fixing a fost sancționată, dar meciurile afectate nu au fost rejucate, lăsând rezultate compromise să influențeze parcursul competiției.",
      "Răspunsul a venit pe server: sâmbătă, 13 iunie, cele patru echipe au organizat un turneu CS2 propriu — semifinale BO3 de la 11:00, finala mică și mare BO5 de la 15:00, totul live. „Noi știm de care parte vrem să fim.”",
    ],
  },
] as const;
```

- [ ] **Step 2: Read Next 16 dynamic-route + notFound docs**

Confirm against `node_modules/next/dist/docs/` the `params: Promise<...>` signature and `generateStaticParams` form for Next 16.

- [ ] **Step 3: Create `src/app/blog/[slug]/page.tsx`**

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { POSTS } from "../../lib/data";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  return { title: post ? `${post.title} — BLG Hub` : "Recap — BLG Hub" };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const GAMES = await getGamesMap();
  const g = GAMES[post.gameId];

  return (
    <>
      <section className="page-hero" style={{ ["--card-tint" as string]: g?.tint } as React.CSSProperties}>
        <div className="td-hero-art" style={{ backgroundImage: gameArt(g, "banner") }} aria-hidden />
        <div className="arena-grid" />
        <div className="td-hero-inner">
          <Link href="/blog" className="ls-ghost-btn td-back">← Toate recap-urile</Link>
          <span className="blog-tag">{post.tag}</span>
          <h1>{post.title}</h1>
          <p className="blog-meta">{post.date} · {post.read} · {g?.short ?? post.gameId}</p>
        </div>
      </section>

      <div className="ls-wrap">
        <article className="ls-section blog-article">
          {post.body.map((para, i) => (
            <p key={i} className="blog-para">{para}</p>
          ))}
        </article>
      </div>
    </>
  );
}
```

- [ ] **Step 4: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Verify in preview**

Navigate `/blog`, click a card → `/blog/recap-ea-fc-world-cup`, confirm body paragraphs render and no 404. Screenshot.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/data.ts src/app/blog/[slug]
git commit -m "feat(blog): real recaps + /blog/[slug] route

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 7: BLG Index component + clasament mount

**Files:**
- Create: `src/app/components/BlgIndex.tsx`
- Modify: `src/app/clasament/page.tsx`

**Interfaces:**
- Consumes: `getBlgIndexRanking` from Task 2.

- [ ] **Step 1: Create `src/app/components/BlgIndex.tsx`**

```tsx
import { getBlgIndexRanking } from "../lib/db/queries/ranking";

function Crest({ seed }: { seed: string }) {
  return (
    <span className="crest" style={{ background: "var(--blg-purple-600)" }}>
      {seed.slice(0, 2).toUpperCase()}
    </span>
  );
}

export async function BlgIndex({ gameSlug = "cs2", limit = 10 }: { gameSlug?: string; limit?: number }) {
  const rows = await getBlgIndexRanking(gameSlug, limit);
  if (rows.length === 0) return null; // fall back to other ladders on the page

  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">BLG Index</h2>
          <p className="ls-sub">Puncte din turneele BLG Hub + ELO FACEIT, combinate. Doar jucători din turneele noastre cu cont FACEIT (CS2).</p>
        </div>
      </div>
      <div className="lb-table">
        <div className="lb-head">
          <span>Loc</span>
          <span>Jucător</span>
          <span className="num">Index</span>
          <span className="num">Puncte</span>
          <span className="num">ELO</span>
          <span className="num">Turnee</span>
        </div>
        {rows.map((r) => (
          <div className="lb-row" key={r.playerId}>
            <span className="lb-rank">#{r.rank}</span>
            <span className="lb-team">
              <Crest seed={r.gamertag ?? r.name} />
              <span>
                <span className="lb-name">{r.gamertag ?? r.name}</span>
                {r.country && <span className="lb-tag">{r.country}</span>}
              </span>
            </span>
            <span className="num lb-pts">{r.index}</span>
            <span className="num">{r.totalPoints}</span>
            <span className="num">{r.faceitElo}</span>
            <span className="num">{r.events}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Mount it on the clasament page**

Edit `src/app/clasament/page.tsx` to render `BlgIndex` first:

```tsx
import { BlgIndex } from "../components/BlgIndex";
import { Leaderboard } from "../components/Leaderboard";
import { PlayerRanking } from "../components/PlayerRanking";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Clasament · BLG Hub",
  description: "Clasamentul jucătorilor și echipelor din scena esports a Moldovei.",
};

export default function ClasamentPage() {
  return (
    <div className="ls-wrap">
      <BlgIndex />
      <PlayerRanking />
      <Leaderboard />
    </div>
  );
}
```

- [ ] **Step 3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: PASS.

- [ ] **Step 4: Verify in preview**

Navigate `/clasament`. If any CS2 roster ELO resolved during seed, BLG Index shows at top; otherwise it renders nothing and the existing ladders show (acceptable). Confirm no console error. Screenshot.

- [ ] **Step 5: Commit**

```bash
git add src/app/components/BlgIndex.tsx src/app/clasament/page.tsx
git commit -m "feat(clasament): BLG Index ranking (BLG points + FACEIT ELO)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 8: Best-effort tournament posters + final verification

**Files:**
- Create (optional): `public/tournaments/*.jpg`
- Possibly modify: `src/app/lib/db/seed.ts` (set `imageUrl` for slugs whose poster was saved), then reseed.

**Interfaces:** none new.

- [ ] **Step 1: Attempt poster extraction from Discord**

Using the logged-in Chrome session (Chrome MCP) on the `#anunturi` channel, locate the announcement images for each tournament. If the image URLs are directly fetchable, download to `public/tournaments/<slug>.jpg` (e.g. `blg-ea-fc-26-world-cup.jpg`). If CSP/download blocks it (per the known IG-extraction constraint), use the localhost-grabber technique. This step is **best-effort** — if it fails, skip to Step 3.

- [ ] **Step 2: Wire saved posters (only if any were saved)**

For each saved poster, set `imageUrl: "/tournaments/<slug>.jpg"` on the matching `PAST` row in `seed.ts`, then run `pnpm db:seed`. Confirm the detail-page hero uses the real poster.

- [ ] **Step 3: Full verification sweep**

Run: `pnpm exec tsc --noEmit && pnpm test`
Expected: tsc clean, all tests pass.

In preview, walk: `/turnee` → click a tournament → detail with podium; `/echipa` → real roster; `/blog` → click → recap; `/clasament` → BLG Index (or graceful fallback). Capture one screenshot per page. Fix any console/runtime error before finishing.

- [ ] **Step 4: Final commit (if posters added)**

```bash
git add public/tournaments src/app/lib/db/seed.ts
git commit -m "feat(turnee): real announcement posters where extractable

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review

**Spec coverage:**
- Migration 0008 + columns → Task 1. ✓
- Seed enrichment (tournaments, podiums, FACEIT snapshots, points) → Task 3. ✓
- `/turnee/[slug]` + bracket query + card links → Task 4. ✓
- Real team → Task 5. ✓
- Recaps + `/blog/[slug]` → Task 6. ✓
- BLG Index (eloBonus + query + component + mount) → Tasks 2 + 7. ✓
- Images best-effort → Task 8. ✓
- Tests (eloBonus, full suite), Next-16 doc reads, no-fabrication → embedded in tasks. ✓

**Placeholder scan:** No TBD/TODO; all code blocks concrete. Image task is explicitly best-effort by design, not a placeholder.

**Type consistency:** `PodiumEntry` defined in Task 1, reused in Tasks 3/4. `getBlgIndexRanking`/`BlgIndexRow` defined Task 2, consumed Task 7. `getTournamentDetail`/`TournamentDetailView` defined Task 4, consumed in same task's page. `eloBonus` defined Task 2, used Tasks 2/3 (indirect). `Player.status` added Task 5, used same task. Names consistent across tasks.
