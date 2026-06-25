# Live + Commentary + Public Polling (Sub-project D) — Design Spec

**Date:** 2026-06-25
**Project:** blghub (Next.js 16.2.6, React 19, Drizzle + Neon)
**Builds on:** A (match model + single_elim) ✅, C (tournament workspace) ✅.
**Parent spec:** `docs/superpowers/specs/2026-06-21-tournament-platform-design.md`.

This spec covers **Sub-project D — Live + commentary + public polling**. Order: A ✅ → C ✅ → **D** → B → E.

---

## 1. Goal

Let the admin run a tournament live: mark matches live, attach a stream URL, and post a timestamped play-by-play commentary timeline per match. Wire the public `/live` and `/bracket` pages off the static `data.ts` arrays and onto live DB data that refreshes by polling (~5s). This makes the platform usable during a real event.

## 2. Scope (locked in brainstorming)

- **Admin live surface = the workspace `Live` tab only** (fills the C placeholder, scoped per-tournament). The global `/admin/live` console (IA item) is deferred.
- **Public wiring = both `/live` and `/bracket`** moved to DB + ~5s polling; `data.ts` `LIVE_MATCHES` and `BRACKETS` removed from those pages.
- **Polling, not websockets** (parent spec §3). Mechanism: a tiny client poller calls `router.refresh()` every 5s, re-running the `force-dynamic` server component against the DB. No new public API routes, no duplicated client render.
- **Commentary = per-match play-by-play timeline**: timestamped admin entries with a `kind` (`info`/`score`/`highlight`), optional `author`. Surfaces in the admin Live tab and on public `/live` for the selected match.
- **One schema change:** add `commentary` table + `commentary_kind` enum (migration `0002`). No other table changes.
- **No `route.ts` under `/admin`.** Every admin Server Action begins with `await requireAdmin()`.
- **neon-http driver has no interactive transactions** — sequential `await db.*` only, never `db.transaction()`.

## 3. Data model (migration 0002)

```ts
export const commentaryKind = pgEnum("commentary_kind", ["info", "score", "highlight"]);

export const commentary = pgTable("commentary", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  kind: commentaryKind("kind").notNull().default("info"),
  author: text("author"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type Commentary = typeof commentary.$inferSelect;
```

Generated via `drizzle-kit generate` → `drizzle/0002_*.sql`, applied to Neon via `db:migrate`.

## 4. Architecture & module boundaries

- **Pure helpers (no DB, TDD):** extend `src/app/lib/tournament/live.ts`
  - `youtubeIdFromUrl(url: string | null): string | null` — extract a YouTube video id from `watch?v=`, `youtu.be/`, or `/embed/` URLs; null otherwise.
  - `liveStageLabel(roundLabel: string | null, bracket: string): "semis" | "final"` — `final` when `bracket === "final"` or label contains "Final"; else `semis`.
  - `groupPublicBracket(rows: PublicBracketRow[]): PublicBracketBundle[]` — group flat match rows into `{ tournamentId, game, title, format, rounds: { label, matches }[] }`, where each match is `{ a, b, sa, sb, live, done }` (the shape the existing public bracket UI consumes).
- **Queries (DB):** `src/app/lib/db/queries/live.ts`
  - `getLiveMatches(): Promise<LiveMatchView[]>` — matches with `status='live'`, joined to tournament→game (slug) and participant names/scores; newest first.
  - `getCommentaryForMatch(matchId): Promise<Commentary[]>` — timeline, newest first.
  - `getPublicBrackets(): Promise<PublicBracketBundle[]>` — all non-`past` tournaments that have matches, their matches + game slug + format name, grouped via `groupPublicBracket`.
- **Admin actions (DB, requireAdmin):** `src/app/admin/tournaments/[id]/live/actions.ts`
  - `setMatchLive(matchId, tournamentId, live: boolean)` → set `status` `live`/`pending` (no-op if `done`).
  - `setMatchStream(matchId, tournamentId, url: string)` → set `streamUrl` (empty → null).
  - `addCommentary(matchId, tournamentId, body, kind)` → insert; reject empty body.
  - `deleteCommentary(id, tournamentId)` → delete.
- **Client poller:** `src/app/components/Poller.tsx` (`"use client"`) — `useEffect` `setInterval(() => router.refresh(), 5000)`, cleared on unmount. Rendered (invisibly) by `/live` and `/bracket` server pages.

## 5. Admin — Live tab

Replace the placeholder at `src/app/admin/tournaments/[id]/live/page.tsx` (server, `force-dynamic`). Load `getMatchesForTournament(id)`; for each match render a `MatchLiveCard` (client where it needs interactivity) with:
- Participant names + scores + status badge.
- **Live toggle** (`setMatchLive`) — disabled when `status='done'`.
- **Stream URL** input + save (`setMatchStream`); shows a "YouTube ✓" hint when `youtubeIdFromUrl` resolves.
- **Commentary**: a composer (body textarea + `kind` select → `addCommentary`) and the timeline (`getCommentaryForMatch`) with per-entry delete (`deleteCommentary`).

Commentary load: the server page loads commentary for all the tournament's matches in one pass (map `matchId → Commentary[]`) and passes each card its slice — avoids N round-trips in the client.

## 6. Public wiring

- **`/live`** (`src/app/live/page.tsx`): read `getLiveMatches()` + commentary for the listed matches; pass to `LiveClient`. Render `<Poller/>`. Empty state when no live match. `LiveClient` adapts: `youtubeId` derived from `streamUrl` (via `youtubeIdFromUrl`); `map`/`viewers` become optional and are hidden when absent; `stage` from `liveStageLabel`. A commentary panel shows the selected match's timeline.
- **`/bracket`** (`src/app/bracket/page.tsx`): read `getPublicBrackets()` instead of `BRACKETS`; keep the existing `MatchCard`/round markup (same `{a,b,sa,sb,live,done}` shape). Render `<Poller/>`. Empty state when no bracket exists.
- `data.ts` `LIVE_MATCHES` and `BRACKETS` are no longer imported by these pages. Leave the arrays in `data.ts` (still referenced elsewhere, e.g. `POSTS`); only drop the two imports.

## 7. Error handling

- Admin actions: empty commentary body → `{ error }`, no insert. `setMatchLive` on a `done` match → no-op (guarded in UI + action). Stream URL stored as-is; only YouTube URLs yield an embed, others just stored.
- Public pages: no live match → friendly empty state; no brackets → friendly empty state. Polling failure is silent (next tick retries).
- `youtubeIdFromUrl` returns null for unrecognized URLs (no throw).

## 8. Testing

- **TDD pure** (`live.test.ts`, vitest):
  - `youtubeIdFromUrl`: `watch?v=ID`, `youtu.be/ID`, `/embed/ID` → `ID`; empty/garbage/null → null.
  - `liveStageLabel`: `bracket="final"` → `final`; label "Finală" → `final`; "Semifinale" → `semis`; null → `semis`.
  - `groupPublicBracket`: rows across rounds → bundles grouped by tournament, rounds ordered by round number, match `a/b/sa/sb` from slots, `live`/`done` from status; bye slot → name placeholder.
- DB queries + admin actions + polling verified live (dev server). Pure helpers are the required gate.

## 9. Out of scope for D

Global `/admin/live` console (deferred); the remaining 5 engines (B); blog (E); per-match public permalink pages (commentary surfaces on `/live` only); viewer counts / map names (not modeled — hidden in UI).
