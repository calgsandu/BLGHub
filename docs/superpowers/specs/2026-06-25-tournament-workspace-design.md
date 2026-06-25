# Tournament Workspace (Sub-project C) — Design Spec

**Date:** 2026-06-25
**Project:** blghub (Next.js 16.2.6, React 19, Drizzle + Neon)
**Builds on:** Sub-project A (match model + `single_elim` engine + minimal bracket UI).
**Parent spec:** `docs/superpowers/specs/2026-06-21-tournament-platform-design.md` (vision, IA, data model, A–E decomposition).

This spec covers **Sub-project C — Tournament Workspace UI**. Order is A ✅ → **C** → D → B → E.

---

## 1. Goal

Replace the three disjoint admin routes under a tournament (`[id]` edit, `[id]/entries`, `[id]/bracket`) with a single **operations-oriented workspace**: a tabbed shell where the admin runs a tournament end-to-end. C delivers the shell, drag-drop seeding, a polished single-elim bracket, and a read-only results view. It does **not** add new engines (B) or live/commentary (D).

## 2. Scope (locked in brainstorming)

- **Workspace = 5 tabs**: Setup · Participanți+Seeding · Bracket · Live · Rezultate.
- **Live tab = placeholder** ("Consolă live — Sub-proiect D"). D fills it in; no rework.
- **Seeding drag-drop only.** Reorder writes the `seed` column. **No bracket slot overrides** (dragging participants between generated tree slots) — deferred.
- **Tree view only.** `single_elim` is the only engine in C's timeframe. The `table` shape (round-robin/groups/swiss/BR) ships in B alongside those engines. `BracketView` is shaped to branch on `shape: "tree" | "table"` so B plugs the table renderer in.
- **No schema changes.** `tournament_entries.seed` (nullable int) already exists. No new tables/columns.
- **No `route.ts` under `/admin`.** Every Server Action starts with `await requireAdmin()`.

## 3. Architecture (Approach A — nested route-segment tabs)

Each tab is a real route segment under `src/app/admin/tournaments/[id]/`. Server components by default; one client island for drag-drop.

```
admin/tournaments/[id]/
  layout.tsx          → loads workspace header (name, format kind+label, status, entry count, champion);
                        renders breadcrumb + <WorkspaceTabs/>. requireAdmin inherited from admin/layout.
  WorkspaceTabs.tsx   → client; active tab via useSelectedLayoutSegment(). Pure nav, no data.
  page.tsx            → redirect(`/admin/tournaments/${id}/setup`)
  setup/page.tsx      → tournament edit form (moved verbatim from today's [id]/page.tsx)
  participants/
    page.tsx          → server: load entries (with seed) + library of addable players/teams
    SeedingList.tsx   → client island: @dnd-kit sortable list, optimistic reorder → reseedEntries
    actions.ts        → reseedEntries (+ re-export/move existing entry add/remove actions)
  bracket/
    page.tsx          → polished tree (upgrade of existing)
    BracketView.tsx   → presentational tree; branches on shape (table = TODO in B)
    MatchScoreForm.tsx, actions.ts → existing, kept
  live/page.tsx       → placeholder card
  results/page.tsx    → server: champion + per-round results table, read-only
```

**Module boundaries:**
- Pure helpers (no DB, unit-tested): `src/app/lib/tournament/workspace.ts`
  - `computeReseed(orderedEntryIds: number[]): { entryId: number; seed: number }[]` — maps drop order to `seed = index + 1`.
  - `deriveStandings(matches: MatchWithParticipants[]): Standings` — champion + per-round result rows from match data. Pure.
- Service/DB: `reseedEntries` writes seeds in one transaction; reuses existing `getEntriesForTournament` + matches query.
- The drag-drop client island (`SeedingList`) is the only `@dnd-kit` consumer.

## 4. Tabs in detail

### 4.1 Setup
Existing edit form, moved from `[id]/page.tsx` to `setup/page.tsx`. No behavior change. Existing edit action keeps working (path-update its `revalidatePath`/redirect targets to the new segment).

### 4.2 Participanți + Seeding
- Server page loads entries ordered by `seed` (nulls last, then `id`) + addable library (players/teams not yet entered), via existing queries.
- Add/remove entry: existing `entries/actions.ts` logic, moved under `participants/actions.ts`.
- **Seeding:** `SeedingList` (client) renders a `@dnd-kit/sortable` vertical list of entries showing seed # + name. On drop, optimistically reorder, then call `reseedEntries(tournamentId, orderedEntryIds)`.
- **Stale-bracket guard:** if matches already exist for the tournament, show a banner: reorder is allowed but the bracket must be regenerated to take effect (C does not rewire a live bracket).

### 4.3 Bracket
Restyle of the A `BracketView` on `admin.css`:
- Horizontal column per round, round label header (Optimi/Sferturi/Semifinale/Finală).
- Match card: both participant names + scores, status badge (pending/live/done), winner highlighted, bye shown as "—".
- Ready match (both entries present, not done) → inline `MatchScoreForm` → `recordMatchResult`.
- Final done → champion banner.
- Empty state → entry count + "Generează bracket" (disabled < 2 entries). Existing → "Regenerează" (guarded confirm).
- `BracketView` branches on engine `shape`; `table` renders a "vine în Sub-proiect B" stub.

### 4.4 Live
Placeholder card only: "Consolă live + comentarii play-by-play — Sub-proiect D." No data, no actions.

### 4.5 Rezultate
Server, read-only. `deriveStandings(matches)`:
- Champion (winner of the `final` match) if decided.
- Per-round table: round label → list of completed matches with scores + winner.
- If no bracket yet → empty hint pointing to the Bracket tab.

## 5. Data & queries

- **Reuse:** `getTournamentById` + format join (header), `getEntriesForTournament` (entries+seed), the A matches query (bracket + results).
- **Header:** a thin `getWorkspaceHeader(id)` assembling name, format kind+label, status, entry count, champion — or compose from existing queries in the layout. Entry count + champion are cheap reads.
- **New action:** `reseedEntries(tournamentId, orderedEntryIds)` — `requireAdmin()`, validate the id set matches the tournament's entries exactly (no foreign/duplicate ids), write `seed = index+1` in one transaction, `revalidatePath` the participants tab.
- **Addable library:** players/teams not already entered — small query under `participants/`.

## 6. Dependencies

Add: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (via corepack pnpm). Consumed only by `SeedingList`.

## 7. Styling

Extend `src/app/admin/admin.css`: workspace tab-nav (active underline/pill), seeding list rows (drag handle, dragging state), bracket polish (round columns, match card, winner highlight, champion banner), results table. Reuse existing admin primitives (`ui.tsx`) where they fit. Brand system, consistent with the Phase-3 redesign.

## 8. Error handling

- `reseedEntries`: id-set mismatch / non-entry id → `{ error }`, no write. Optimistic UI rolls back on error.
- Reorder after bracket generated → allowed, banner warns regeneration is required; no silent rewire.
- Bracket generate/score errors → existing A behavior (friendly inline `{ error }`, no DB change).

## 9. Testing

- **TDD pure helpers** (`workspace.test.ts`, vitest):
  - `computeReseed`: order → contiguous `seed = index+1`; handles single entry, preserves the given order, output length = input length.
  - `deriveStandings`: champion taken from done `final`; rounds grouped + ordered; in-progress bracket yields no champion; empty matches → empty standings.
- Drag-drop interaction, route redirects, and presentational rendering are **not** unit-tested. Live verification (dev server) confirms: tabs navigate + deep-link, seeding drag persists + survives reload, bracket scores still auto-advance, results show champion after a final.

## 10. Migration notes

- Move `[id]/page.tsx` (edit) → `setup/page.tsx`; `[id]/page.tsx` becomes a redirect to `setup`.
- Move `[id]/entries/*` → `[id]/participants/*` (keep actions, add seeding).
- Keep `[id]/bracket/*` in place; upgrade `BracketView`.
- Update all inbound links (tournaments list "Bracket"/edit links, tournament edit page) to the new segments.

## 11. Out of scope for C

Bracket slot overrides (drag between tree slots); `table` renderer (B); live console + commentary + public polling (D); blog (E); remaining engines (B).
