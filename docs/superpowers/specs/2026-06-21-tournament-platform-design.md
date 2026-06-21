# Tournament Platform — Design Spec

**Date:** 2026-06-21
**Project:** blghub (Next.js 16.2.6, React 19, Drizzle + Neon, existing admin from Phases 1–3)
**This spec covers Sub-project A** (the engine foundation). The full platform vision + decomposition is captured below as context; B–E get their own specs later.

---

## 1. Vision & mental-model shift

The current admin is **resource-oriented** (CRUD lists of games/players/teams/tournaments). The platform should be **tournament-operations-oriented**: the live tournament is the center, and games/players/teams/formats become a reusable **library** the tournament consumes. The admin must be comfortable to *run a tournament live* — seed, generate a bracket, enter scores that auto-advance winners, mark matches live, post play-by-play commentary, manage the blog.

## 2. Information architecture (target)

```
PANOU            (overview + "live now")
TURNEE ▸ list → open a tournament → WORKSPACE tabs:
          Setup · Participants+Seeding · Bracket · Live/Matches · Results
LIVE             (global: every live match — score + stream + commentary)
BLOG             (posts)
LIBRARY ▸ Games · Players · Teams · Formats   (reusable building blocks; today's CRUD)
```

## 3. Locked decisions (from brainstorming)

- **Public realtime:** polling (~5s refetch on live pages). No websockets/SSE. Stays on the current stack.
- **Formats:** all 6 supported, via a **pluggable engine** — one `FormatEngine` interface, one isolated module per `format_kind`.
- **Live/commentary:** per-match **play-by-play timeline** (timestamped admin entries) + score + stream link + `live` flag. Surfaces on `/live` and the match view.
- **Drag-and-drop:** `@dnd-kit` for seeding order and bracket slot overrides (Sub-project C).
- **Blog:** full CRUD; feeds `/blog`.

## 4. Data model (full platform — tables introduced across A–E)

| Table | Sub-project | Purpose | Key fields |
|---|---|---|---|
| `matches` | **A** | one confrontation | `tournament_id`, `round` (int), `round_label`, `bracket` (enum `winners`/`losers`/`group`/`final`), `position`, `best_of`, `status` (`pending`/`live`/`done`), `winner_entry_id`, `next_match_id`, `next_slot`, `loser_next_match_id`, `loser_next_slot`, `stream_url`, `starts_at`, `sort_order` |
| `match_participants` | **A** | who plays a match | `match_id`, `entry_id` (nullable = TBD), `slot`, `score`, `placement`, `points`, `is_winner` |
| `commentary` | **D** | play-by-play | `match_id`, `body`, `kind` (`info`/`score`/`highlight`), `author`, `created_at` |
| `posts` | **E** | blog | `slug`, `game_id`, `title`, `excerpt`, `body`, `tag`, `read_time`, `status` (`draft`/`published`), `published_at` |

`match_participants` is a separate table (not `a`/`b` columns on `matches`) so the same model covers 2-player head-to-head (elim, round-robin, swiss, groups) AND N-player BR lobbies (placement + points). Elimination advancement is expressed by `next_match_id` + `next_slot` (winner) and `loser_next_match_id` (double-elim loser).

## 5. Decomposition & delivery order

| # | Sub-project | Scope |
|---|---|---|
| **A** | Engine foundation + `single_elim` | `matches`/`match_participants` tables, `FormatEngine` interface + registry, full `single_elim` module (generate + auto-advance), service layer, **minimal** admin bracket UI (generate, enter score, see advancement). End-to-end with one format. |
| B | Remaining engines | `double_elim`, `round_robin`, `groups_ko`, `swiss`, `br_points` on the A interface |
| C | Tournament Workspace UI | stage tabs, drag-drop seeding (`@dnd-kit`), polished bracket (tree + table), inline scoring |
| D | Live + commentary | live console, `commentary` timeline, wire public `/live` + `/bracket` (polling) |
| E | Blog admin | `posts` CRUD → `/blog` |

**Order: A → C → D → B → E.**

---

# Sub-project A — Engine foundation + single elimination

## A.1 Goal

Stand up the match data model and a pluggable format engine, implement single elimination end-to-end (generate a seeded bracket, enter scores, auto-advance winners to the final), behind a minimal admin UI on the tournament page. This proves the platform spine with one real format.

## A.2 Architecture

- **Pure engine (no DB):** `src/app/lib/tournament/engine/` — the `FormatEngine` interface, shared types, and the `single_elim` module are pure functions over plain data. Independently unit-tested (TDD). No Drizzle imports here.
- **Service layer (DB):** `src/app/lib/tournament/service.ts` — loads tournament/entries, calls the engine, persists `matches`/`match_participants` in a transaction. The only place engine output meets the database.
- **Server Actions:** `src/app/admin/tournaments/[id]/bracket/actions.ts` — `generateBracket`, `recordMatchResult`, each starting with `await requireAdmin()`.
- **Minimal UI:** `src/app/admin/tournaments/[id]/bracket/page.tsx` + a `BracketView` (tree) + inline score form. Polished later in C.
- **Queries:** `src/app/lib/db/queries/matches.ts` — read a tournament's matches + participants for rendering.

### Module boundaries
- `engine/types.ts` — `FormatEngine`, `EngineEntry`, `GeneratedStructure`, `GeneratedMatch`, `GeneratedParticipant`, `ResultContext`, `ResultEffect`.
- `engine/single-elim.ts` — the single_elim implementation.
- `engine/index.ts` — registry `getEngine(kind): FormatEngine`; only `single_elim` registered; others throw `EngineNotImplementedError` (filled in B).
- `service.ts` — `generateBracket(tournamentId)`, `recordMatchResult(matchId, scoreA, scoreB)`.

## A.3 Data model (A tables)

`matches`:
- `id` serial pk
- `tournamentId` int notNull → tournaments.id (cascade)
- `round` int notNull, `roundLabel` text
- `bracket` enum `match_bracket` (`winners`/`losers`/`group`/`final`) notNull default `winners`
- `position` int notNull (slot index within the round, 0-based)
- `bestOf` int notNull default 1
- `status` enum `match_status` (`pending`/`live`/`done`) notNull default `pending`
- `winnerEntryId` int → tournament_entries.id (set null on delete)
- `nextMatchId` int → matches.id (self, set null), `nextSlot` int
- `loserNextMatchId` int → matches.id (self, set null), `loserNextSlot` int  *(unused by single_elim; present for double_elim in B)*
- `streamUrl` text, `startsAt` timestamptz, `sortOrder` int notNull default 0
- `createdAt` timestamptz notNull defaultNow

`match_participants`:
- `id` serial pk
- `matchId` int notNull → matches.id (cascade)
- `entryId` int → tournament_entries.id (cascade); nullable = TBD slot
- `slot` int notNull (1 or 2 for head-to-head)
- `score` int, `placement` int, `points` int
- `isWinner` boolean notNull default false
- unique(`matchId`, `slot`)

Enums added: `match_bracket`, `match_status`. Migration via drizzle-kit, applied to Neon.

## A.4 Engine interface

```ts
export type EngineEntry = { entryId: number; seed: number; label: string };

export type GeneratedParticipant = { slot: number; entryId: number | null };
export type GeneratedMatch = {
  key: string;                 // temp id used to wire next-match links pre-persist
  round: number;
  roundLabel: string;
  bracket: "winners" | "losers" | "group" | "final";
  position: number;
  bestOf: number;
  participants: GeneratedParticipant[];
  nextMatchKey: string | null; // winner destination
  nextSlot: number | null;
  loserNextMatchKey: string | null;
  loserNextSlot: number | null;
  sortOrder: number;
};
export type GeneratedStructure = { matches: GeneratedMatch[] };

export type ResultParticipant = { slot: number; entryId: number | null; score: number | null };
export type ResultContext = {
  match: { round: number; bracket: string; position: number; nextMatchId: number | null; nextSlot: number | null; loserNextMatchId: number | null; loserNextSlot: number | null };
  participants: ResultParticipant[];
  scores: { slot: number; score: number }[];
};
export type ResultEffect = {
  winnerEntryId: number | null;
  loserEntryId: number | null;
  perParticipant: { slot: number; score: number; isWinner: boolean }[];
  // where to place the winner/loser next (resolved DB ids from the match row)
  advanceWinnerToMatchId: number | null; advanceWinnerToSlot: number | null;
  advanceLoserToMatchId: number | null; advanceLoserToSlot: number | null;
};

export interface FormatEngine {
  kind: string;
  shape: "tree" | "table";
  generate(entries: EngineEntry[], params: Record<string, unknown>): GeneratedStructure;
  onResult(ctx: ResultContext): ResultEffect;
}
```

## A.5 `single_elim` behavior

- **generate:** sort entries by `seed` (asc; nulls/ties by entry order). Bracket size = next power of two ≥ count. Standard seed pairing per round 1 (1–N, 2–(N-1), … using the canonical seed order so top seeds meet late). Empty slots are **byes** (`entryId: null`). Build rounds R1…final; each match's `nextMatchKey`/`nextSlot` points to the parent. `roundLabel`: "Optimi"/"Sferturi"/"Semifinale"/"Finală" derived from rounds-from-end (Romanian). `bracket` = `winners`, last match `final`. `bestOf` from `params.bestOf ?? 1`. A bye auto-resolves: if a R1 match has one real entry and one null, the real entry is pre-advanced (its `onResult` is implied; service marks it done and seeds the next match). `loserNext* = null`.
- **onResult:** winner = participant with higher score (reject ties → service returns a validation error before calling, or engine returns no winner). Set `isWinner`. `advanceWinnerToMatchId/Slot` taken from the match row's `nextMatchId/nextSlot`. Loser advancement null. If `nextMatchId` is null, this was the final → `advanceWinnerTo* = null` and the tournament champion is `winnerEntryId`.

## A.6 Service layer

- `generateBracket(tournamentId)`: `requireAdmin()`. Load tournament (+ `format.kind`, `format.params`), load seeded entries (order by `seed` nulls last, then `id`) with display names. Call `getEngine(kind)` — if `single_elim`, proceed; else throw `EngineNotImplementedError` surfaced as a friendly message. In a transaction: delete existing `matches` for the tournament (cascade clears participants), insert matches (two passes: insert rows to get ids, then update `nextMatchId`/`nextSlot` by resolving `nextMatchKey`), insert participants, auto-resolve byes (advance the lone entry into its next match slot). `revalidatePath` the bracket page.
- `recordMatchResult(matchId, scoreA, scoreB)`: `requireAdmin()`. Load the match + participants + its next-match link. Validate both slots have entries and scores are non-negative integers and not tied. Build `ResultContext`, call `engine.onResult`, then in a transaction: update participants' scores + `isWinner`, set match `status=done` + `winnerEntryId`, and place the winner into `advanceWinnerToMatchId`/slot (update that participant row). If final, set the tournament's `winnerPlayerId`/`winnerTeamId` (per mode) and optionally `status=past`. `revalidatePath`.

## A.7 Minimal admin UI

- Route `src/app/admin/tournaments/[id]/bracket/page.tsx` (`force-dynamic`, `requireAdmin` via layout). A "Bracket" link added to the tournaments list + the tournament edit page.
- If no matches exist: show entry count and a **"Generează bracket"** button (calls `generateBracket`). Disabled with a hint if fewer than 2 entries.
- If matches exist: render `BracketView` — a horizontal column per round, match cards showing the two participant names + scores + status badge. Each non-done match with both entries present shows an inline score form (two number inputs + "Salvează") → `recordMatchResult`. A "Regenerează" button (guarded confirm) re-runs generation.
- This UI is intentionally minimal; Sub-project C replaces it with the full workspace + drag-drop. Styling uses the existing `admin.css` classes.

## A.8 Error handling

- Generation: no format / unsupported kind / < 2 entries → friendly inline error, no DB change.
- Result: tie, missing participant, non-integer score → `{ error }` returned to the form, no advancement.
- Regeneration wipes existing matches — guarded by a confirm in the UI; the action itself is idempotent (clears then rebuilds).

## A.9 Testing

- **TDD core — pure engine** (`single-elim.test.ts`, vitest): generate produces correct bracket size and bye count for non-power-of-two fields (e.g. 6 entries → 8-slot bracket, 2 byes); seed pairing places seed 1 vs lowest, top seeds in opposite halves; `nextMatchKey` links form a valid tree to a single final; `onResult` reports the higher-score winner and the correct advance target; final match yields champion + null advance. Table-driven over several entry counts (2, 3, 5, 8, 16).
- Service layer validated by a focused integration check against a Neon test branch (generate 8-entry bracket → 7 matches; record results down one path → champion set). Optional if branch setup is heavy; the pure-engine tests are the required gate.

## A.10 Out of scope for A

Other 5 engines (B); drag-drop seeding + polished workspace (C); commentary + live console + public polling wiring (D); blog (E). `loser_next_*` columns exist but are unused until double-elim in B.
