# Player Ranking (MD) + Partners — Design

Date: 2026-06-27
Status: approved (user authorized full implementation)

## Goal
Inspired by mpl.md / cyberlife.md. Add two things BLG Hub lacks:
1. **National player ranking** — ladder of Moldovan players (CS2 first, extensible per game).
2. **Partners/sponsors section** — admin-managed.

## Decisions (from brainstorm)
- Ranking source = **hybrid**: primary ladder = internal BLG points from tournaments; FACEIT ELO shown as secondary stat.
- Game scope = **CS2 only now**, schema keyed by `gameId` for later expansion.
- Points model = **placement × tournament size**.
- Partners = **admin CRUD + DB**, shown on homepage (+ footer strip).

## Points model
```
BASE[placement]: 1→100, 2→70, 3→50, 4→35, 5–8→20, 9–16→10, else→5
sizeFactor = max(1, log2(participantCount))
award      = round(BASE[placement] × sizeFactor)
```
- Solo tournament → points to the entry's player.
- Team tournament → every team member gets the team's placement points (full, not split).
- Idempotent: recompute deletes the tournament's prior rows and rewrites.

## Placement derivation (pure, tested)
- `round_robin` / `br_points` → standings rank (reuse `engine/standings`).
- Elimination (`single_elim`, `double_elim`, `groups_ko`, `swiss`) → order by
  elimination round (lost later = better), champion (never lost) first, tiebreak total wins, then name.

## Schema (drizzle migration)
- `partner_tier` enum: `principal | media | partener`.
- `partners(id, name, logo_url, url, tier default 'partener', sort_order default 0, created_at)`.
- `player_ranking_points(id, player_id fk, tournament_id fk cascade, game_id fk, points, placement, created_at)`.
- `players` += `faceit_nickname text`, `faceit_elo integer`, `faceit_skill_level integer` (cache).

## Modules
- `lib/ranking/points.ts` (pure) + `points.test.ts`: BASE, sizeFactor, award, `computePlacements`.
- `lib/ranking/service.ts`: `recalcTournamentRanking(id)` — DB read → compute → delete+insert.
- `lib/db/queries/ranking.ts`: `getPlayerRanking(gameSlug)` aggregated ladder.
- `lib/db/queries/partners.ts`: `getPartners()`.
- `lib/faceit/client.ts` += `getPlayerByNickname(nickname)`.

## UI
- `components/PlayerRanking.tsx` (server): ladder table — Loc, Jucător, Evenimente, Puncte, ELO.
- `components/Partners.tsx` (server): grouped by tier.
- `/clasament` page: team Leaderboard + PlayerRanking.
- Homepage: PlayerRanking (top 5) + Partners sections.
- Nav: add `/clasament`. Footer: partners logo strip.

## Admin
- `/admin/partners` CRUD (mirror players pattern) + nav link.
- Player edit: `faceit_nickname` field + "Sync FACEIT" action caching elo (cs2).
- Tournament `ranking` tab: "Recalculează puncte" button → `recalcTournamentRanking`.

## Out of scope (v1)
Full player profile pages, match history, multi-game tabs, automatic country filtering.
