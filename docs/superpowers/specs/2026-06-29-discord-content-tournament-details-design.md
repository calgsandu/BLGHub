# Real Discord Content + Tournament Detail Pages + BLG Index Ranking

Date: 2026-06-29
Branch: `redesign/identity-arcade-horizon`

## Goal

Replace placeholder content across BLG Hub with real data sourced from the
community Discord (`#💥anunturi`), add a clickable tournament detail page, real
team roster, real recaps with a working `/blog/[slug]` route, and a combined
"BLG Index" ranking that blends BLG tournament points with FACEIT ELO.

## Source of truth for data

Decision: **edit `seed.ts` (+ static `team.ts` / `data.ts`), then `pnpm seed`
against Neon.** Reproducible and versioned; no direct ad-hoc writes to live DB.

## Real data extracted from Discord

Tournaments (BLG-organized):

| Tournament | Game | Date | Mode | Prize | Entry | Result |
|---|---|---|---|---|---|---|
| BLG CS2 1v1 CUP | cs2 (online/FACEIT) | 2026-05-09 | solo | 5000 lei | 150 lei | no result posted → `past`, no podium |
| BLG EA FC 26 DUO Summer Cup | eafc26 | 2026-05-30 | team | 5000 lei | 250 lei/echipă | 🥇 mbullat7 & Britman · 🥈 iRares & Victor Cebanov |
| BLG CS2 4-Team Invitational | cs2 | 2026-06-13 | team | — | — | recap only (teams hidden by organizer) |
| BLG EA FC 26 — World Cup Edition (1v1) | eafc26 | 2026-06-27 | solo | — | 150 lei | 🥇 Blanaru Rareș (iRares) 4–3 · 🥈 Bulat Mihai (mbullat7) · 🥉 Alex Armașu (5–1), 27 participanți |

Note: `seed.ts` already contains a May-31 "EA FC 26 Cup 2v2" and a Jun-27 "World
Cup" entry. These are the **same** events — enrich them in place (date/winner/
podium/location/entry), do not duplicate. Add the two missing CS2 events.

Team — **BLG ESPORTS** (CS2 roster, from MPL qualifier announcement):
Haru-22, DARK_lin4k, Abraham27, Baki, Diss-OcciO, + Khiuks (Founder / substitute).

Partners (already seeded): iziPlay, FB Kits, etc. — keep.

## Scope (4 parts + ranking)

### 1. Data layer — migration `0008` + seed enrichment

Migration `drizzle/0008_*.sql` adds to `tournaments`:
- `location text`
- `image_url text`
- `entry_fee text`
- `participants integer`
- `podium jsonb not null default '[]'::jsonb` — array of `{ place, name, detail? }`

Update `schema.ts` to match. Apply via the project's migrate path, then `pnpm seed`.

`seed.ts` changes:
- Enrich the two EA FC tournaments with real date/location/entry/winner/podium.
- Add `BLG CS2 1v1 CUP` (past, no podium) and `BLG CS2 4-Team Invitational` (past, recap-linked, no podium/bracket).
- Create podium players (Bulat Mihai, Britman, Blanaru Rareș, Alex Armașu, Victor Cebanov) and set `winnerPlayerId` / `winnerTeamId` where applicable.
- Award BLG ranking points directly for known podiums by inserting
  `playerRankingPoints` rows via `awardForPlacement(placement, participants)`
  (EA FC events have no `matches`, so points are seeded from podium, not derived).
- Seed FACEIT nickname + ELO/level snapshots for CS2 players who qualify
  (BLG ESPORTS roster + CS2 cup rosters OBLIVION/ALIVE). ELO fetched live during a
  one-off seed step using the existing faceit client (`FACEIT_API_KEY` present);
  snapshot persisted to `players.faceitElo`/`faceitSkillLevel`, refreshable later
  via the admin "Sync FACEIT" action.
- Award CS2 BLG points: CS2 Cup #1 podium (OBLIVION 🥇, ALIVE 🥈) → members get
  points, so the BLG Index has real CS2 content.

### 2. `/turnee/[slug]` detail page (new route)

Server component, `dynamic = "force-dynamic"`. New query
`getTournamentDetail(slug)` joins game + format + winner player/team and returns
the new columns. Layout:
- Hero with `image_url` (fallback `gameArt(game,"banner")`), name, game·mode tag, status pill.
- Description (real Discord text, trimmed).
- Meta grid: Start (date) · Locație · Fond premii · Taxă · Format · Slots/Participanți.
- Podium block 🥇🥈🥉 from `podium` jsonb (hidden if empty).
- Partners strip (reuse existing partners query/component).
- Register CTA → `/inregistrare` **only when status is `open`/`closing`**.
- Brackets are intentionally **not** embedded for the seeded past events (no match
  data). `getBracketForTournament(id)` is added for completeness (reuses
  `groupPublicBracket`, no status filter) and rendered only if matches exist.

Wire cards in `turnee/page.tsx` and `components/Tournaments.tsx` to link to
`/turnee/${slug}` (both active grid and past table rows) instead of `/inregistrare`.

### 3. Real team — `lib/team.ts`

Replace the 8 fake players with the 6 BLG ESPORTS members. No fabricated K/D
stats for real people. Each card shows game (CS2) + role + status; the three
stat bars are populated with **real FACEIT data** where the handle resolves
(ELO, Skill Level, and a third real metric e.g. matches/winrate from the faceit
client), and where a handle doesn't resolve, the bars are replaced with
role/status text rather than invented numbers. Khiuks shown as Founder / Sub.

`TeamReveal.tsx` stays as-is structurally; if a player has no resolvable stats,
render a status line instead of empty bars (small conditional).

### 4. Recaps — `lib/data.ts` POSTS + new `/blog/[slug]` route

`/blog/[slug]` does not exist today (cards 404). Add `src/app/blog/[slug]/page.tsx`
(server component, `generateStaticParams` from POSTS, `notFound()` on miss).
Replace fake POSTS with real recaps (with `body` content added to the post shape):
- EA FC World Cup final (iRares champion).
- EA FC 2v2 Summer Cup champions (mbullat7 & Britman).
- BLG ESPORTS MPL x Razer x Ultra playoff run + the joint withdrawal communiqué
  (match-fixing) — framed factually, quoting only short fragments.
- BLG CS2 4-Team Invitational (Jun 13) recap.

Blog list (`blog/page.tsx`) already maps POSTS — keep, just ensure links resolve.

### 5. BLG Index ranking (combined BLG points + FACEIT ELO)

New query `getBlgIndexRanking(gameSlug = "cs2", limit = 10)`:
- Players with **≥1 BLG points row in that game AND non-null `faceitElo`**.
- `blgPoints = sum(points)`, `elo = faceitElo`.
- `index = blgPoints + eloBonus(elo)` where `eloBonus(elo) = round(elo / 40)`
  (≈25 pts at 1000 ELO, ≈50 at 2000 — BLG points stay dominant, ELO adds flavor).
  `eloBonus` exported from `lib/ranking/points.ts` and unit-tested.
- Order by `index` desc, then `blgPoints` desc; cap at `limit`.

Surface: extend the `clasament` page. Show **BLG Index** as the primary compact
table (Loc · Jucător · Index · Puncte · ELO · Nivel · Turnee), top 10. Keep the
existing live Moldova FACEIT ladder + `Leaderboard` below as secondary. When the
BLG Index is empty (no qualifying players), fall back to current behavior.

New component `components/BlgIndex.tsx`; `PlayerRanking` left intact for the
fallback/secondary view.

## Images

During implementation, attempt to pull real announcement posters from Discord
(logged-in Chrome + a localhost grabber, per the IG-extraction technique). On
success, save under `public/tournaments/<slug>.jpg` and set `image_url`. On
failure, leave `image_url` null → detail page falls back to game art. Best-effort,
non-blocking.

## Testing

- `lib/ranking/points.ts`: unit-test `eloBonus` and the index ordering helper.
- `getBlgIndexRanking` filtering/ordering covered by a query-shape test where the
  existing test harness allows (mirror existing ranking tests).
- Typecheck (`tsc`) + existing test suite must pass after changes.
- Manual verification via preview: `/turnee`, a `/turnee/[slug]` detail, `/echipa`,
  `/blog/[slug]`, `/clasament`.

## Out of scope

- Bracket reconstruction for the CS2 4-Team Invitational (organizer hid teams).
- Any admin-UI changes for the new tournament columns (seed-driven for now).
- Live re-sync scheduling for FACEIT ELO (manual admin action already exists).

## Files touched

- `drizzle/0008_*.sql` (new) · `src/app/lib/db/schema.ts`
- `src/app/lib/db/seed.ts`
- `src/app/lib/db/queries/tournaments.ts` (detail query) · `queries/live.ts` (bracket-by-tournament) · `queries/ranking.ts` (BLG Index)
- `src/app/lib/ranking/points.ts` (+ test)
- `src/app/turnee/[slug]/page.tsx` (new) · `src/app/turnee/page.tsx` · `src/app/components/Tournaments.tsx`
- `src/app/lib/team.ts` · `src/app/components/TeamReveal.tsx`
- `src/app/lib/data.ts` · `src/app/blog/[slug]/page.tsx` (new)
- `src/app/components/BlgIndex.tsx` (new) · `src/app/clasament/page.tsx`
- `public/tournaments/*` (best-effort posters)
