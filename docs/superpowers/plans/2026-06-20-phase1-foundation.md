# Phase 1 — Data Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hardcoded `src/app/lib/data.ts` with a Neon Postgres + Drizzle datastore, seed it from current data, expose a repository layer, and switch public pages to read from the DB so future admin edits surface on the site.

**Architecture:** Drizzle ORM over Neon serverless (HTTP driver). A single `schema.ts` is the source of truth for tables and types. A repository layer (`lib/db/queries/*`) exposes async read functions returning the same shapes the existing components expect. Public pages/components become async server components that call the repo layer; the one client page (`live`) is split into a server fetcher + client view. Brackets and blog stay on `data.ts` (Phase 4 / out of scope).

**Tech Stack:** Next.js 16.2.6, React 19, Drizzle ORM, `@neondatabase/serverless`, drizzle-kit, tsx (seed runner), vitest (unit tests for pure transforms).

## Global Constraints

- Next.js is **16.2.6** with breaking changes vs older docs — before writing Next-specific code (async server components, splitting client/server), read the relevant guide under `node_modules/next/dist/docs/`.
- Package manager is **pnpm via corepack 11.5.0**. Build-script approvals live in `pnpm-workspace.yaml` (already configured for sharp/unrs-resolver). Use `corepack pnpm ...` to match the user's shell; the standalone `pnpm` is an older 10.x.
- All money/text fields preserved verbatim from `data.ts` (e.g. `"50 000 MDL"`, `"€2 500"`). Currency strings are free text, not numeric.
- Romanian UI copy and existing dark esports styling must not change in this phase — only the data source changes.
- Secrets: `DATABASE_URL` lives in `.env.local` (gitignored via `.env*`). Commit a `.env.example`.
- DB-reading code runs only in server components / server modules. Never import `lib/db` into a `"use client"` file.
- In scope to migrate to DB: **games, players, teams, tournaments (active + past), live matches**. Staying static this phase: **BRACKETS, POSTS** and the pure helpers `STEAM_IMG`, `STEAM_HEADER`, `HOME_LINEUP`.

---

### Task 1: Project scaffolding — deps, Neon project, env, Drizzle config, DB client

**Files:**
- Modify: `package.json` (deps + scripts)
- Create: `drizzle.config.ts`
- Create: `.env.example`
- Create: `.env.local` (NOT committed)
- Create: `src/app/lib/db/index.ts`

**Interfaces:**
- Produces: `db` (Drizzle client) exported from `src/app/lib/db/index.ts`; npm scripts `db:generate`, `db:migrate`, `db:push`, `db:seed`.

- [ ] **Step 1: Install dependencies**

```bash
corepack pnpm add drizzle-orm @neondatabase/serverless
corepack pnpm add -D drizzle-kit tsx vitest dotenv
```

- [ ] **Step 2: Create the Neon project and capture the connection string**

Use the Neon MCP (`create_project` with name `blghub`) OR the Neon console. Then get the pooled connection string (`get_connection_string`). It looks like:
`postgresql://<user>:<pwd>@<host>-pooler.eu-central-1.aws.neon.tech/<db>?sslmode=require`

- [ ] **Step 3: Write `.env.example` and `.env.local`**

`.env.example`:
```bash
# Neon Postgres pooled connection string
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DB?sslmode=require"
```

`.env.local` (real value from Step 2):
```bash
DATABASE_URL="postgresql://...real...?sslmode=require"
```

- [ ] **Step 4: Add npm scripts to `package.json`**

Add to the `"scripts"` block:
```json
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:seed": "tsx src/app/lib/db/seed.ts",
    "test": "vitest run"
```

- [ ] **Step 5: Create `drizzle.config.ts`**

```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/app/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
  casing: "snake_case",
});
```

- [ ] **Step 6: Create the DB client `src/app/lib/db/index.ts`**

```ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle({ client: sql, schema, casing: "snake_case" });
```

- [ ] **Step 7: Verify the connection**

Run: `corepack pnpm tsx -e "import 'dotenv/config'; import {neon} from '@neondatabase/serverless'; const sql=neon(process.env.DATABASE_URL!); sql\`select 1 as ok\`.then(r=>console.log(r))"`
Expected: `[ { ok: 1 } ]`

- [ ] **Step 8: Commit**

```bash
git add package.json pnpm-lock.yaml drizzle.config.ts .env.example src/app/lib/db/index.ts
git commit -m "feat(db): add drizzle + neon client and config"
```

---

### Task 2: Schema and migration

**Files:**
- Create: `src/app/lib/db/schema.ts`
- Create: `drizzle/` (generated migration files)

**Interfaces:**
- Produces: tables `games, players, teams, teamMembers, tournamentFormats, tournaments, tournamentEntries`; enums `formatKind, tournamentStatus, tournamentMode`; inferred types `Game, NewGame, Player, Team, TournamentFormat, Tournament, TournamentEntry` (via `$inferSelect`/`$inferInsert`).

- [ ] **Step 1: Write `src/app/lib/db/schema.ts`**

```ts
import {
  pgTable, pgEnum, serial, integer, text, boolean,
  timestamp, jsonb, primaryKey, unique, check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const formatKind = pgEnum("format_kind", [
  "single_elim", "double_elim", "round_robin", "groups_ko", "swiss", "br_points",
]);
export const tournamentStatus = pgEnum("tournament_status", [
  "open", "closing", "full", "past",
]);
export const tournamentMode = pgEnum("tournament_mode", ["team", "solo"]);

export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  short: text("short").notNull(),
  steamAppId: integer("steam_app_id"),
  tint: text("tint").notNull(),
  tag: text("tag").notNull(),
  live: boolean("live").notNull().default(false),
  posY: text("pos_y").notNull().default("20%"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  gamertag: text("gamertag"),
  avatarUrl: text("avatar_url"),
  country: text("country"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tag: text("tag"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const teamMembers = pgTable("team_members", {
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.teamId, t.playerId] })]);

export const tournamentFormats = pgTable("tournament_formats", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kind: formatKind("kind").notNull(),
  params: jsonb("params").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tournaments = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  prize: text("prize"),
  maxSlots: integer("max_slots"),
  status: tournamentStatus("status").notNull().default("open"),
  mode: tournamentMode("mode").notNull(),
  formatId: integer("format_id").references(() => tournamentFormats.id),
  winnerPlayerId: integer("winner_player_id").references(() => players.id),
  winnerTeamId: integer("winner_team_id").references(() => teams.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tournamentEntries = pgTable("tournament_entries", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  playerId: integer("player_id").references(() => players.id, { onDelete: "cascade" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "cascade" }),
  seed: integer("seed"),
}, (t) => [
  check("entry_one_participant", sql`(${t.playerId} is null) <> (${t.teamId} is null)`),
  unique("entry_unique_player").on(t.tournamentId, t.playerId),
  unique("entry_unique_team").on(t.tournamentId, t.teamId),
]);

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Player = typeof players.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TournamentFormat = typeof tournamentFormats.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
export type TournamentEntry = typeof tournamentEntries.$inferSelect;
```

- [ ] **Step 2: Generate the migration**

Run: `corepack pnpm db:generate`
Expected: a new SQL file under `drizzle/` (e.g. `0000_*.sql`) and `drizzle/meta/` snapshot created.

- [ ] **Step 3: Apply the migration to Neon**

Run: `corepack pnpm db:migrate`
Expected: output ends without error; migration recorded.

- [ ] **Step 4: Verify tables exist**

Run: `corepack pnpm tsx -e "import 'dotenv/config'; import {neon} from '@neondatabase/serverless'; const sql=neon(process.env.DATABASE_URL!); sql\`select table_name from information_schema.tables where table_schema='public' order by 1\`.then(r=>console.log(r.map(x=>x.table_name)))"`
Expected: array including `games, players, teams, team_members, tournament_formats, tournaments, tournament_entries`.

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/db/schema.ts drizzle/
git commit -m "feat(db): tournament schema + initial migration"
```

---

### Task 3: Pure helpers + view transforms (TDD)

These are the only pieces with real logic, so they are unit-tested. `STEAM_IMG`/`STEAM_HEADER`/`HOME_LINEUP` move out of `data.ts` into a dependency-free util. View transforms map DB rows into the exact shapes existing components consume (so component JSX needs minimal change).

**Files:**
- Create: `src/app/lib/steam.ts`
- Create: `src/app/lib/db/transforms.ts`
- Create: `src/app/lib/db/transforms.test.ts`

**Interfaces:**
- Produces:
  - `STEAM_IMG(id: number): string`, `STEAM_HEADER(id: number): string`, `HOME_LINEUP: string[]` from `lib/steam.ts`.
  - `type GameView = { id: number; name: string; short: string; tint: string; tag: string; live: boolean; posY: string; steamAppId: number | null }`.
  - `gamesBySlug(rows: Game[]): Record<string, GameView>` from `transforms.ts`.

- [ ] **Step 1: Write the failing test `src/app/lib/db/transforms.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { gamesBySlug, type GameView } from "./transforms";
import type { Game } from "./schema";

const row = (over: Partial<Game> = {}): Game => ({
  id: 1, slug: "cs2", name: "Counter-Strike 2", short: "CS2",
  steamAppId: 730, tint: "#F8C9D4", tag: "FPS", live: true, posY: "20%",
  createdAt: new Date(), ...over,
});

describe("gamesBySlug", () => {
  it("keys games by their slug", () => {
    const map = gamesBySlug([row(), row({ id: 2, slug: "dota", short: "DOTA 2" })]);
    expect(Object.keys(map)).toEqual(["cs2", "dota"]);
    expect(map.cs2.short).toBe("CS2");
  });

  it("maps steamAppId and live through", () => {
    const map = gamesBySlug([row({ steamAppId: 570, live: false })]);
    const g: GameView = map.cs2;
    expect(g.steamAppId).toBe(570);
    expect(g.live).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test, verify it fails**

Run: `corepack pnpm test transforms`
Expected: FAIL — cannot find module `./transforms`.

- [ ] **Step 3: Create `src/app/lib/steam.ts`**

```ts
export const STEAM_IMG = (id: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`;
export const STEAM_HEADER = (id: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`;

export const HOME_LINEUP = ["cs2", "dota", "apex", "fc24", "tekken"];
```

- [ ] **Step 4: Create `src/app/lib/db/transforms.ts`**

```ts
import type { Game } from "./schema";

export type GameView = {
  id: number;
  name: string;
  short: string;
  tint: string;
  tag: string;
  live: boolean;
  posY: string;
  steamAppId: number | null;
};

export function gamesBySlug(rows: Game[]): Record<string, GameView> {
  const out: Record<string, GameView> = {};
  for (const g of rows) {
    out[g.slug] = {
      id: g.id, name: g.name, short: g.short, tint: g.tint,
      tag: g.tag, live: g.live, posY: g.posY, steamAppId: g.steamAppId,
    };
  }
  return out;
}
```

- [ ] **Step 5: Run the test, verify it passes**

Run: `corepack pnpm test transforms`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/steam.ts src/app/lib/db/transforms.ts src/app/lib/db/transforms.test.ts vitest.config.ts 2>/dev/null; git add -A
git commit -m "feat(db): steam helpers + game view transform with tests"
```

> Note: if vitest needs config, create `vitest.config.ts` with `import { defineConfig } from "vitest/config"; export default defineConfig({ test: { environment: "node" } });` and include it in the commit.

---

### Task 4: Seed script (port `data.ts`)

Ports games, tournaments (active + past), and derives players/teams + entries from the current static data. Idempotent: clears the migrated tables first, then inserts.

**Files:**
- Create: `src/app/lib/db/seed.ts`

**Interfaces:**
- Consumes: `db` from `./index`, all tables from `./schema`.
- Produces: populated DB; script exits 0.

- [ ] **Step 1: Write `src/app/lib/db/seed.ts`**

```ts
import "dotenv/config";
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
```

- [ ] **Step 2: Run the seed**

Run: `corepack pnpm db:seed`
Expected: `Seed complete.`

- [ ] **Step 3: Verify row counts**

Run: `corepack pnpm tsx -e "import 'dotenv/config'; import {neon} from '@neondatabase/serverless'; const sql=neon(process.env.DATABASE_URL!); Promise.all([sql\`select count(*) from games\`, sql\`select count(*) from tournaments\`, sql\`select count(*) from tournament_formats\`]).then(r=>console.log(r.map(x=>x[0].count)))"`
Expected: `[ '8', '12', '5' ]` (8 games, 6 active + 6 past = 12 tournaments, 5 distinct active formats).

- [ ] **Step 4: Run seed again to confirm idempotency**

Run: `corepack pnpm db:seed`
Expected: `Seed complete.` and re-running Step 3 still yields `[ '8', '12', '5' ]`.

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/db/seed.ts
git commit -m "feat(db): seed games/tournaments/winners from static data"
```

---

### Task 5: Repository query layer

Async read functions returning shapes the components consume. Active vs past tournaments are split; the games map is keyed by slug (matching old `GAMES`).

**Files:**
- Create: `src/app/lib/db/queries/games.ts`
- Create: `src/app/lib/db/queries/tournaments.ts`
- Create: `src/app/lib/db/queries/players.ts`
- Create: `src/app/lib/db/queries/teams.ts`

**Interfaces:**
- Consumes: `db`, schema tables, `gamesBySlug`/`GameView` from `../transforms`.
- Produces:
  - `getGamesMap(): Promise<Record<string, GameView>>`
  - `getGames(): Promise<Game[]>`
  - `type TournamentView = { id: number; gameSlug: string; name: string; slug: string; startsAt: Date | null; prize: string | null; maxSlots: number | null; status: "open"|"closing"|"full"|"past"; mode: "team"|"solo"; format: string | null }`
  - `getActiveTournaments(): Promise<TournamentView[]>`
  - `type PastTournamentView = TournamentView & { winner: string | null }`
  - `getPastTournaments(): Promise<PastTournamentView[]>`
  - `getPlayers(): Promise<Player[]>`, `getTeams(): Promise<Team[]>`

- [ ] **Step 1: Create `src/app/lib/db/queries/games.ts`**

```ts
import { db } from "../index";
import { games } from "../schema";
import type { Game } from "../schema";
import { gamesBySlug, type GameView } from "../transforms";

export async function getGames(): Promise<Game[]> {
  return db.select().from(games).orderBy(games.id);
}

export async function getGamesMap(): Promise<Record<string, GameView>> {
  return gamesBySlug(await getGames());
}
```

- [ ] **Step 2: Create `src/app/lib/db/queries/tournaments.ts`**

```ts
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
```

- [ ] **Step 3: Create `src/app/lib/db/queries/players.ts` and `teams.ts`**

`players.ts`:
```ts
import { db } from "../index";
import { players } from "../schema";
import type { Player } from "../schema";

export async function getPlayers(): Promise<Player[]> {
  return db.select().from(players).orderBy(players.name);
}
```

`teams.ts`:
```ts
import { db } from "../index";
import { teams } from "../schema";
import type { Team } from "../schema";

export async function getTeams(): Promise<Team[]> {
  return db.select().from(teams).orderBy(teams.name);
}
```

- [ ] **Step 4: Type-check**

Run: `corepack pnpm tsc --noEmit`
Expected: no errors in `lib/db/queries/*`.

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/db/queries
git commit -m "feat(db): repository query layer for games/tournaments/players/teams"
```

---

### Task 6: Switch public pages/components to the repo layer

Migrated symbols: `GAMES → getGamesMap()`, `TOURNAMENTS → getActiveTournaments()`, `PAST_TOURNAMENTS → getPastTournaments()`, `LIVE_MATCHES` (stays static in `data.ts` for now — it is volatile live state, treated like brackets), `TEAMS → getTeams()` (fixes the broken `Leaderboard` import), `STEAM_IMG/STEAM_HEADER/HOME_LINEUP → lib/steam.ts`.

> Decision: `LIVE_MATCHES` and `BRACKETS` and `POSTS` remain in `data.ts` this phase. Components using only those + games will fetch games from the DB but keep the static arrays.

**Files:**
- Modify: `src/app/components/Tournaments.tsx`
- Modify: `src/app/components/Winners.tsx`
- Modify: `src/app/components/Leaderboard.tsx`
- Modify: `src/app/components/Hero.tsx`
- Modify: `src/app/components/LiveStrip.tsx`
- Modify: `src/app/components/BlogStrip.tsx`
- Modify: `src/app/components/Bracket.tsx`
- Modify: `src/app/components/GameCard.tsx`
- Modify: `src/app/turnee/page.tsx`
- Modify: `src/app/blog/page.tsx`, `src/app/blog/[slug]/page.tsx`
- Modify: `src/app/inregistrare/RegisterForm.tsx` + `src/app/inregistrare/page.tsx`
- Modify: `src/app/live/page.tsx` (split) + Create: `src/app/live/LiveClient.tsx`

**Interfaces:**
- Consumes: all `queries/*` functions + `lib/steam.ts`.

- [ ] **Step 1: Read the Next 16 async-component guidance**

Run: `ls node_modules/next/dist/docs/` then read the file(s) covering server components / data fetching. Confirm async server components are the supported pattern (no `getServerSideProps`).

- [ ] **Step 2: Update import-only swaps for `STEAM_*` and `Game` type**

In every file currently importing `STEAM_IMG`, `STEAM_HEADER`, `HOME_LINEUP` from `../lib/data` (or `../../lib/data`), change those named imports to come from the corresponding-depth `lib/steam` path. Files: `GameCard.tsx`, `Tournaments.tsx`, `LiveStrip.tsx`, `BlogStrip.tsx`, `Winners.tsx` (uses GAMES only), `Hero.tsx`, `turnee/page.tsx`, `blog/page.tsx`, `blog/[slug]/page.tsx`, `live/page.tsx`.
In `GameCard.tsx`, change `import type { Game }` to `import type { GameView as Game } from "../lib/db/transforms";`.

- [ ] **Step 3: Convert server components that read GAMES/TOURNAMENTS to async + DB**

For each server component, make the function `async` and replace the static import with a query call. Example — `Tournaments.tsx` header becomes:
```tsx
import { STEAM_IMG } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments } from "../lib/db/queries/tournaments";

export default async function Tournaments() {
  const GAMES = await getGamesMap();
  const tournaments = await getActiveTournaments();
  // ...render using `tournaments` (TournamentView[]) and GAMES[slug]
}
```
Apply the analogous change to `Winners.tsx` (`getGamesMap` + `getPastTournaments`), `Hero.tsx` (`getGamesMap` + `HOME_LINEUP` from `lib/steam`), `Leaderboard.tsx` (`getTeams` replacing the broken `TEAMS` import), `Bracket.tsx` (`getGamesMap`; keep `BRACKETS` from `data.ts`), `LiveStrip.tsx` (`getGamesMap`; keep `LIVE_MATCHES` from `data.ts`), `BlogStrip.tsx` (`getGamesMap`; keep `POSTS` from `data.ts`).

> When a `TournamentView` uses `gameSlug` + `startsAt` (Date) where the old `Tournament` used `gameId` (slug) + `date` (string), update the JSX: look up `GAMES[t.gameSlug]`, and render dates with a helper, e.g. `t.startsAt?.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })`. The old `taken/max/format` fields: `taken` is dropped (not in DB this phase) — render slots as `t.maxSlots` only, or hide the "x/y taken" UI. `format` is `t.format`.

- [ ] **Step 4: Update `turnee/page.tsx` (server component)**

Make it `async`; replace the data import with:
```tsx
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments, getPastTournaments } from "../lib/db/queries/tournaments";
import { STEAM_IMG } from "../lib/steam";

export default async function TurneePage() {
  const GAMES = await getGamesMap();
  const tournaments = await getActiveTournaments();
  const past = await getPastTournaments();
  // ...adapt JSX (gameSlug, startsAt, maxSlots, format, past[].winner)
}
```

- [ ] **Step 5: Update blog pages (keep POSTS static, games from DB)**

In `blog/page.tsx` and `blog/[slug]/page.tsx`: make `async`, import `POSTS` from `../lib/data` (keep), `STEAM_HEADER` from `../lib/steam`, and `getGamesMap` from the db queries; replace `GAMES` usage with the fetched map.

- [ ] **Step 6: Fix the `inregistrare` registration form (client) via props**

`inregistrare/page.tsx` (make it a server component if not already) fetches active tournaments and passes them down:
```tsx
import { getActiveTournaments } from "../lib/db/queries/tournaments";
import RegisterForm from "./RegisterForm";

export default async function InregistrarePage() {
  const tournaments = await getActiveTournaments();
  return <RegisterForm tournaments={tournaments} />;
}
```
In `RegisterForm.tsx` (`"use client"`): remove `import { TOURNAMENTS } from "../lib/data"`, add a prop `{ tournaments }: { tournaments: TournamentView[] }` (import the type with `import type { TournamentView } from "../lib/db/queries/tournaments";`), and use `tournaments` in place of `TOURNAMENTS`.

- [ ] **Step 7: Split the `live` page (client → server fetch + client view)**

Create `src/app/live/LiveClient.tsx` containing the current `live/page.tsx` body, marked `"use client"`, accepting props `{ GAMES, matches }` where `GAMES: Record<string, GameView>` and `matches` is the `LIVE_MATCHES` array type. Then replace `src/app/live/page.tsx` with a server component:
```tsx
import { getGamesMap } from "../lib/db/queries/games";
import { LIVE_MATCHES } from "../lib/data";
import { STEAM_HEADER } from "../lib/steam";
import LiveClient from "./LiveClient";

export default async function LivePage() {
  const GAMES = await getGamesMap();
  return <LiveClient GAMES={GAMES} matches={LIVE_MATCHES} steamHeader={STEAM_HEADER} />;
}
```
(`LiveClient` keeps the interactive bits; `STEAM_HEADER` can be imported directly in the client file from `lib/steam` since it is a pure function — passing it as a prop is optional.)

- [ ] **Step 8: Verify the app builds and runs**

Run: `corepack pnpm build`
Expected: build succeeds, no type errors, no "TEAMS is not exported" error.
Then run `corepack pnpm dev` and load `/`, `/turnee`, `/live`, `/inregistrare`, `/blog`, `/bracket` — confirm data renders (games, tournaments, past winners, leaderboard teams).

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(web): read games/tournaments/teams from DB; fix Leaderboard TEAMS import"
```

---

### Task 7: Trim `data.ts` to remaining static data

**Files:**
- Modify: `src/app/lib/data.ts`

**Interfaces:**
- Produces: `data.ts` exporting only `LIVE_MATCHES`, `BRACKETS`, `POSTS` and their types (`BracketMatch`, `BracketBundle`). Removes `GAMES`, `Game`, `TOURNAMENTS`, `Tournament`, `PAST_TOURNAMENTS`, `STEAM_IMG`, `STEAM_HEADER`, `HOME_LINEUP` (now sourced from DB / `lib/steam`).

- [ ] **Step 1: Edit `data.ts`** — delete the migrated exports (`GAMES`, `Game` type, `STEAM_IMG`, `STEAM_HEADER`, `HOME_LINEUP`, `Tournament` type, `TOURNAMENTS`, `PAST_TOURNAMENTS`). Keep `LIVE_MATCHES`, `BracketMatch`, `BracketBundle`, `BRACKETS`, `POSTS`.

> `LIVE_MATCHES` and `BRACKETS` reference games by string key (e.g. `"cs2"`) — those keys still match `games.slug`, so lookups via the DB `GAMES` map keep working.

- [ ] **Step 2: Confirm no dangling imports**

Run: `grep -rn "lib/data" src --include='*.tsx' --include='*.ts'`
Expected: only files importing `LIVE_MATCHES`, `BRACKETS`, `POSTS` (i.e. `live/page.tsx`, `bracket/page.tsx`, `components/Bracket.tsx`, `components/LiveStrip.tsx`, `components/BlogStrip.tsx`, `blog/*`).

- [ ] **Step 3: Build to confirm**

Run: `corepack pnpm build`
Expected: success, no "X is not exported from lib/data" errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/lib/data.ts
git commit -m "refactor(data): trim data.ts to brackets/posts/live (rest now in DB)"
```

---

## Self-Review

**Spec coverage (Phase 1 sections of the design spec):**
- §3 Architecture (repo layer, server actions later, Drizzle) → Tasks 1, 2, 5.
- §4 Data model (all 7 tables + enums) → Task 2.
- §5 Seed (port data.ts, no brackets) → Task 4.
- §10 Phase 1 (deps, schema, migrations, seed, repo layer, public pages read DB; bracket page keeps data.ts) → Tasks 1–7.
- Discovered bug (Leaderboard imports nonexistent `TEAMS`) → fixed in Task 6 Step 3.

**Placeholder scan:** No TBD/TODO. The one "adapt JSX" instruction in Task 6 Step 3/4 names the exact field renames (`gameId→gameSlug`, `date→startsAt`, `taken` dropped, `format` kept) so it is actionable rather than vague.

**Type consistency:** `GameView` (transforms.ts) is reused as `GAMES` map value everywhere; `TournamentView`/`PastTournamentView` (queries/tournaments.ts) are the single tournament shapes consumed by components and the register form. `getGamesMap`, `getActiveTournaments`, `getPastTournaments`, `getTeams`, `getPlayers` names are consistent across Tasks 5 and 6.

**Note on Auth (Phase 2) and Brackets (Phase 4):** out of this plan by design.
