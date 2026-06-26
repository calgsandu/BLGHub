# FaceIt Ranking Integration — Design

Date: 2026-06-26
Status: Approved (autonomous — user authorized continuing to goal without per-step review)
Scope: blghub — pull FACEIT participant ELO for a tournament and show a ranking.

## Reality of the FACEIT API (drives the whole design)

- FACEIT **Data API** is **read-only**. Base `https://open.faceit.com/data/v4`,
  auth header `Authorization: Bearer <FACEIT_API_KEY>`.
- There is **no** endpoint to create/register a tournament via API. The organizer
  (admin) creates a **championship** on faceit.com and gets a `championship_id`.
  Our app only **reads** it.
- ELO lives at `player.games[gameKey].faceit_elo` (and `.skill_level`, 0–10).
  `GET /championships/{id}/subscriptions` returns `items[].roster[]` with
  `player_id`, `nickname`, `skill_level` (no guaranteed elo) → we fetch each
  player to get `faceit_elo`.
- Docs are incomplete on exact JSON; the client parses defensively and the pure
  transform is fixture-tested. **Live shapes must be validated once a real
  `FACEIT_API_KEY` + championship_id exist** (we have neither at build time).

## Goal

Admin attaches a FACEIT `championship_id` to a tournament; the app fetches the
participating players and renders a ranking sorted by FACEIT ELO.

## Architecture

### Data
- Add nullable column `tournaments.faceit_championship_id text` (drizzle migration).
  Also `tournaments.faceit_game_key text` (e.g. `cs2`) so we read the right ELO;
  defaults from the tournament's game when blank.

### `src/app/lib/faceit/` (server-only module)
- `types.ts` — `FaceitPlayer`, `FaceitSubscriptions`, `RankingRow`.
- `client.ts` — thin fetch wrapper. Reads `process.env.FACEIT_API_KEY`.
  - `faceitConfigured(): boolean`
  - `getChampionshipSubscriptions(id): Promise<RosterMember[]>` (flattens
    `items[].roster[]`; also handles solo championships where items are players).
  - `getPlayer(playerId): Promise<FaceitPlayer | null>`
  - All GETs use `next: { revalidate: 600 }` (ELO drifts slowly) and never throw
    to the caller — return `null`/`[]` on non-200 so the UI degrades.
- `ranking.ts` — **pure**:
  - `buildRanking(players: FaceitPlayer[], gameKey: string): RankingRow[]`
    → maps each to `{ playerId, nickname, avatar, country, elo, skillLevel }`,
    drops players without that game, sorts by `elo` desc, assigns 1-based `rank`.
- `championship.ts` — orchestrator:
  - `getChampionshipRanking(championshipId, gameKey): Promise<{ rows: RankingRow[]; error?: "no-key" | "not-found" | "empty" }>`
    → subscriptions → unique player_ids → `getPlayer` (bounded concurrency)
    → `buildRanking`.

### Admin surface
- `TournamentForm`: add "FACEIT Championship ID" + "FACEIT game key (opțional)"
  fields. `actions.ts readTournament` reads them into the insert/update value.
- New workspace tab **"Ranking"**: route `admin/tournaments/[id]/ranking/page.tsx`,
  added to `WorkspaceTabs` TABS. Server component renders `FaceitRanking`.
- `FaceitRanking` component states:
  - no `FACEIT_API_KEY` → notice "Setează FACEIT_API_KEY în env".
  - no `faceit_championship_id` → notice "Adaugă un Championship ID în Setup".
  - empty/not-found → notice.
  - ok → table reusing existing `.lb-table/.lb-head/.lb-row` styles: rank,
    avatar+nickname, skill level badge, ELO.
- Component is self-contained so it can later be dropped on a public page.

### Env
- Add `FACEIT_API_KEY=` to `.env.example` with a comment. Real value is supplied
  by the admin/user (build cannot set it).

## Non-goals
- No DB snapshot table for ranking (read-through cache only — YAGNI).
- No write-back to FACEIT (impossible — read-only API).
- No public tournament detail page (none exists yet); ranking is admin-facing.

## Testing
- Unit (`ranking.test.ts`): sorts by elo desc, assigns ranks, drops players
  missing the game key, handles empty input.
- Unit (`client.test.ts`): with `globalThis.fetch` mocked — builds correct URL +
  Bearer header; returns `[]`/`null` on non-200; `faceitConfigured` reflects env.
- No live API test (no key). Manual live validation documented as a follow-up.

## Files
- Migrate: `src/app/lib/db/schema.ts` (+ generated migration).
- New: `src/app/lib/faceit/{types,client,ranking,championship}.ts`,
  `ranking.test.ts`, `client.test.ts`,
  `src/app/admin/tournaments/[id]/ranking/page.tsx`,
  `src/app/components/FaceitRanking.tsx`.
- Edit: `TournamentForm.tsx`, `actions.ts`, `WorkspaceTabs.tsx`, `.env.example`,
  `globals.css` (only if new styles needed beyond `.lb-*`).
