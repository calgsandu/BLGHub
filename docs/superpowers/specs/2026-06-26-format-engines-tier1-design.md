# Format Engines Tier 1 (Sub-project B1) — Design Spec

**Date:** 2026-06-26
**Project:** blghub (Next.js 16.2.6, React 19, Drizzle + Neon)
**Builds on:** A (engine + single_elim) ✅, C (workspace) ✅, D (live+commentary) ✅.
**Parent spec:** `docs/superpowers/specs/2026-06-21-tournament-platform-design.md`.

This spec covers **Sub-project B1 — the three format engines that fit the current generate-upfront interface**: `double_elim`, `round_robin`, `br_points`, plus the `table`-shape renderer and the service/UI generalizations they require. Order: A ✅ → C ✅ → D ✅ → **B1** → B2 (`swiss` + `groups_ko`) → E.

---

## 1. Goal

Implement three more `FormatEngine` modules on the existing pure interface, register them, and make the service + admin UI drive them: bracketed `double_elim` (winners + losers + grand final), `round_robin` (all-play-all standings), and `br_points` (battle-royale lobbies scored by placement points). Add a `table`-shape renderer (match list + standings) for the non-tree formats. After B1, four of six formats work end-to-end.

## 2. Scope (locked in brainstorming)

- **In:** `double_elim`, `round_robin`, `br_points` engines; standings helpers; service generalization (use the tournament's real engine; handle loser advancement; N-participant result path for BR); `table` renderer; admin result entry for table formats.
- **Out (→ B2):** `swiss` (needs round-by-round `generateNextRound`), `groups_ko` (needs two-phase group→KO seeding). These need an interface extension, designed separately.
- **Defaults (no further questions):** round_robin points Win=3 / Draw=1 / Loss=0, tiebreak by wins then score difference then name; `double_elim` single grand final (no bracket reset); `br_points` points table from `format.params.pointsTable` with a sensible fallback, `rounds` from `format.params.rounds ?? 3`.
- **No schema change.** `matches` (`bracket` enum already has `losers`/`group`/`final`; `loser_next_*` columns exist) and `match_participants` (`placement`, `points` columns exist) already cover everything.
- **neon-http: sequential ops only**, never `db.transaction()`. Every admin Server Action begins with `await requireAdmin()`.

## 3. Engines (pure, TDD) — `src/app/lib/tournament/engine/`

### 3.1 `double-elim.ts` (shape `tree`)
Power-of-two-padded field (byes like single_elim). Generates three brackets upfront:
- **Winners (WB):** identical structure to single_elim but `bracket: "winners"`; the WB final's winner goes to the grand final, its loser drops to the last losers round.
- **Losers (LB):** `2·(k−1)` rounds where `k = log2(size)`. LB alternates *minor* rounds (LB survivors meet each other) and *major* rounds (LB survivors meet the freshly-dropped WB losers). WB round-`r` losers drop into LB round `1` (r=1) or `2·(r−1)` (r≥2). Straightforward positional pairing — **no LB seeding crossover** (YAGNI; a valid, fully-wired, playable LB is the goal, not rematch avoidance).
- **Grand final:** one match, `bracket: "final"`, WB champion (slot 1) vs LB champion (slot 2).

Wiring: each WB match sets `nextMatchKey`/`nextSlot` (winner → next WB or grand final) and `loserNextMatchKey`/`loserNextSlot` (loser → its LB match). Each LB match sets `nextMatchKey` (winner → next LB or grand final). Byes auto-resolve in the service exactly as today (a lone real entry advances; in double_elim a WB R1 bye also means no real loser drops — the LB slot stays `null` and is later filled or treated as a bye by the same lone-entry rule).

`onResult`: 2-score head-to-head. Winner → `advanceWinnerTo*` (from `nextMatchId/Slot`). Loser → `advanceLoserTo*` (from `loserNextMatchId/Slot`); when `loserNextMatchId` is null the loser is eliminated. Grand-final winner → champion (null advance).

### 3.2 `round-robin.ts` (shape `table`)
Single group, everyone plays everyone once. **Circle method** schedules `n` (or `n+1` if odd, with a bye) players into `n−1` (or `n`) rounds, `floor(n/2)` matches per round. All matches `bracket: "group"`, `round` = the round number, `roundLabel: "Runda N"`, no next-links (`nextMatchKey: null`). `bestOf` from params.

`onResult`: 2 scores. Winner = higher score; equal = **draw allowed** (no winner, both `isWinner: false`). No advancement (`advanceWinnerTo* = null`). Standing is derived separately, not via advancement.

### 3.3 `br-points.ts` (shape `table`)
`rounds = params.rounds ?? 3` lobby matches, each `bracket: "group"`, `round` = lobby number, `roundLabel: "Lobby N"`, containing **all entries** as participants (`slot` = 1..n in seed order). No next-links.

`onResult`: receives a `score` per slot interpreted as **placement** (1 = first). Maps placement → points via `params.pointsTable` (array index 0 = 1st place points) with fallback `[10,8,6,5,4,3,2,1]` then 0 for lower places. `perParticipant` carries `score` (= points awarded) and `placement`; `isWinner` true only for placement 1. No advancement.

### 3.4 Standings (pure, TDD) — `src/app/lib/tournament/engine/standings.ts`
- `type StandingRow = { entryId: number | null; name: string; played: number; wins: number; draws: number; losses: number; points: number; scoreFor: number; scoreAgainst: number; rank: number }`
- `roundRobinStandings(matches: StandingsMatch[]): StandingRow[]` — Win=3/Draw=1/Loss=0; sort by points desc, wins desc, (scoreFor−scoreAgainst) desc, name asc; assign `rank`.
- `brPointsStandings(matches: StandingsMatch[]): StandingRow[]` — sum `points` per entry across lobbies; `played` = lobbies entered; sort by points desc, then best placement count, then name; `rank`. (`wins`/`draws`/`losses` unused → 0.)
- `StandingsMatch` is a minimal shape (`status`, `participants: { entryId, name, score, placement, points, isWinner }[]`) the queries already produce from `match_participants`.

`engine/index.ts` registers `double_elim`, `round_robin`, `br_points`. `getEngineShape` already returns each engine's `shape`.

## 4. Service generalization — `src/app/lib/tournament/service.ts`

1. **Use the tournament's real engine.** `recordMatchResult` currently hardcodes `getEngine("single_elim")`. Load the tournament's `format.kind` and call `getEngine(fmt.kind)`. (Generation already uses the real engine.)
2. **Loser advancement.** After applying the effect, if `effect.advanceLoserToMatchId`/`Slot` and `loserEntryId` are set, `setSlotEntry(...)` the loser into its LB slot. Mirrors winner advancement.
3. **N-participant result path.** Add `recordLobbyResult(matchId, placements: { slot: number; placement: number }[])`: validates placements (positive ints, no missing slot), builds a `ResultContext` whose `scores` carry placement, calls the engine's `onResult`, writes `score`/`placement`/`points`/`isWinner` per participant, marks the match `done`. No advancement. Reused by `round_robin`? No — round_robin uses the 2-score `recordMatchResult`. `recordLobbyResult` is BR-only.
4. **Champion for table formats.** Elimination formats set the champion on the final match (unchanged). For `round_robin`/`br_points` there is no final match: after a result, if **all** the tournament's matches are `done`, set the champion to the rank-1 entry from the format's standings. Encapsulate as `maybeSetStandingsChampion(tournamentId, kind)`.
5. `generateBracket` is largely unchanged — it already calls the real engine and wires `loser_next_*`. Confirm the bye auto-resolver doesn't misfire for table formats (group matches always have both slots filled → unaffected).

## 5. Admin UI

- **Result entry by shape.** The Bracket tab keeps the tree view + inline `MatchScoreForm` (2 scores) for `tree` engines (`single_elim`, `double_elim`).
- **Table formats** render via the new `table` branch of `BracketView`:
  - **round_robin:** a match list grouped by round, each pending 2-player match with the inline `MatchScoreForm`; plus a **standings table** (`roundRobinStandings`).
  - **br_points:** a per-lobby block; each lobby shows participants with a `LobbyResultForm` (a placement number input per participant → `recordLobbyResult`); plus a **standings table** (`brPointsStandings`).
- **`MatchScoreForm`** stays as-is (2 scores → `recordResultAction`). **`LobbyResultForm`** is new (client; one number input per participant; submits placements). The bracket `actions.ts` gains `recordLobbyAction(matchId, tournamentId, prev, fd)` wrapping `recordLobbyResult`.
- The Results tab and public `/bracket` already render `tree` via grouping; for `table` formats they show the standings table (reuse the standings helpers).

## 6. BracketView changes — `src/app/admin/tournaments/[id]/bracket/BracketView.tsx`

- **tree branch:** group matches by `bracket` side (`winners` / `losers` / `final`) into labelled sections, each section then by round (columns). single_elim (all `winners` + one `final`) still renders correctly; double_elim shows three sections.
- **table branch:** replace the B-stub with: round/lobby match list (with the right result form per format) + a standings table. The branch needs the format `kind` to choose row form (score vs placement) and standings helper, so `BracketView` gains a `kind: string` prop.

## 7. Error handling

- double_elim: same validations as single_elim (both slots set, non-negative integer scores, no tie). Loser drop only when `loserNextMatchId` set.
- round_robin: tie allowed (draw); both slots always set within a group match.
- br_points: placements must be positive integers, one per participant, no duplicate placement within a lobby (reject with `{ error }`).
- Generation: `< 2` entries rejected (existing). br_points with 1 lobby and `< 2` entries → same guard.
- All engine `onResult` are pure and total (no throws); the service validates inputs before calling.

## 8. Testing (TDD — the required gate)

Pure-engine + standings tests (`double-elim.test.ts`, `round-robin.test.ts`, `br-points.test.ts`, `standings.test.ts`, vitest):
- **double_elim generate:** N=4 → WB 3 matches (2+1) + LB 2 matches + grand final = 6; every WB match has a `loserNextMatchKey`; links form a single grand final; N=8 → WB 7 + LB 6 + final 1 = 14, correct match counts per LB round. **Playthrough:** simulate WB + LB results for N=4 through `onResult` advancement targets to a single champion.
- **double_elim onResult:** winner advances to `nextMatch`, loser to `loserNextMatch`; LB loser (no `loserNextMatchId`) eliminated; grand-final winner → champion (null advance).
- **round_robin generate:** n=4 → 6 matches across 3 rounds, every pair exactly once; n=5 → 10 matches across 5 rounds (bye each round). `onResult`: higher score wins; equal = draw (no winner).
- **br_points generate:** rounds=3, n=5 → 3 lobby matches each with 5 participants. `onResult`: placement→points via table; placement 1 → isWinner, correct points; placement beyond table → 0.
- **standings:** `roundRobinStandings` ranks by points then wins then diff (table-driven); `brPointsStandings` sums points across lobbies and ranks. Bye/incomplete matches excluded from played counts.

Service + admin forms + table renderer verified live (generate brackets on test tournaments, record results, watch standings/champion update). Pure tests are the gate.

## 9. Out of scope for B1

`swiss`, `groups_ko` (B2 — need interface extension); bracket reset in the grand final; LB seeding crossover (rematch avoidance); editing a recorded result (re-generate to reset); per-format public bracket polish beyond the standings table.
