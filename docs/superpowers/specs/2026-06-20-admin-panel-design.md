# Admin Panel — Design Spec

**Date:** 2026-06-20
**Project:** blghub (Next.js 16.2.6, React 19, Tailwind 4 — esports tournament site, Moldova)
**Scope:** Phases 1–3 (data foundation, auth, admin CRUD). Brackets = Phase 4, separate spec.

> NOTE for implementers: This Next.js (16.2.6) has breaking changes vs training data (see `AGENTS.md`). Read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code (Server Actions, middleware, route conventions). Neon Auth implementation MUST be verified against official docs + the installed `.d.ts` — the vendor MCP has been confidently wrong before.

---

## 1. Goal

Replace the hardcoded data in `src/app/lib/data.ts` with a real datastore and give the site owner a flexible admin panel to manage games, players, teams, tournament formats, and tournaments. Public pages must reflect admin changes.

## 2. Decisions (locked)

- **Persistence:** Neon Postgres + Drizzle ORM.
- **Auth:** Neon Auth / Hexclave (Stack), admin-role gated `/admin`.
- **Flexibility model:** rich curated formats + config. Code knows the format *kinds*; admin composes named presets with params. NOT a runtime meta-model.
- **Players & teams:** separate entities. Players are global and reusable; teams group players.
- **Brackets:** deferred to Phase 4 (own spec). No bracket/match tables in this spec.
- **Blog (`posts`):** out of admin scope for now.
- **Delivery order:** Phase 1 → 2 → 3.

## 3. Architecture

- **Mutations:** Next.js Server Actions (not API routes).
- **Reads:** Server Components calling a repository layer.
- **Repository layer:** `src/app/lib/db/` — Drizzle schema + typed query functions. Replaces direct imports of `data.ts`. Public pages (`turnee`, `live`, `bracket`, home components) import from the repo layer instead of `data.ts`.
- **Forms:** minimal client components; submit to Server Actions.
- **Styling:** reuse existing dark esports aesthetic from current components.
- **New deps:** `drizzle-orm`, `drizzle-kit` (dev), Neon serverless driver, Neon Auth SDK.

### Module boundaries
- `lib/db/schema.ts` — table definitions (single source of truth for types).
- `lib/db/index.ts` — Drizzle client (Neon connection).
- `lib/db/queries/*.ts` — one file per entity (games, players, teams, formats, tournaments, entries). Pure read functions.
- `lib/actions/*.ts` — Server Actions (create/update/delete) per entity; validate input, call Drizzle, `revalidatePath`.
- `app/admin/**` — admin routes (RSC lists + client forms).

## 4. Data model

| Table | Purpose | Key fields |
|---|---|---|
| `games` | games catalog | `id`, `slug` (unique), `name`, `short`, `steam_app_id`, `tint`, `tag`, `live` (bool), `pos_y`, `created_at` |
| `players` | global players | `id`, `name`, `gamertag`, `avatar_url`, `country`, `created_at` |
| `teams` | teams | `id`, `name`, `tag`, `logo_url`, `created_at` |
| `team_members` | players↔teams | `team_id` (fk), `player_id` (fk), PK(team_id, player_id) |
| `tournament_formats` | format presets | `id`, `name`, `kind` (enum), `params` (jsonb), `created_at` |
| `tournaments` | tournaments | `id`, `game_id` (fk), `name`, `slug` (unique), `starts_at` (timestamptz), `prize` (text), `max_slots` (int), `status` (enum), `mode` (enum), `format_id` (fk, nullable), `winner_player_id`/`winner_team_id` (nullable), `created_at` |
| `tournament_entries` | registrations | `id`, `tournament_id` (fk), `player_id` (nullable fk), `team_id` (nullable fk), `seed` (int, nullable). CHECK: exactly one of player_id/team_id set |

**Enums:**
- `format_kind`: `single_elim`, `double_elim`, `round_robin`, `groups_ko`, `swiss`, `br_points`
- `tournament_status`: `open`, `closing`, `full`, `past`
- `tournament_mode`: `team`, `solo`

**`tournament_formats.params` (jsonb)** holds kind-specific config, e.g. `{ "best_of": 3, "group_size": 4, "third_place": true }`. Code reads params per kind. This is where "rich + config" flexibility lives.

**Notes:**
- `games.live` and the old `viewers` field are really live-state, not catalog data. Keep `live` as an admin-editable flag for now; drop `viewers` from the table (was demo-only) — derive/hardcode later if needed.
- A tournament's `mode` constrains which entries are valid: `team` → team entries, `solo` → player entries. Enforced in the entry Server Action.
- `winner_*` columns are nullable and set when a tournament is marked `past`.

## 5. Seed

`drizzle-kit` migrations create the schema. A seed script (`lib/db/seed.ts`, run once) ports the current `data.ts` content: 8 games, 6 tournaments + 6 past tournaments, derived format presets, and placeholder players/teams parsed from existing bracket/winner names. Bracket data (`BRACKETS`) is NOT seeded (Phase 4).

## 6. Admin routes

All under `/admin`, protected by Neon Auth + middleware; only admin-role users pass, others rejected/redirected to login.

| Route | Function |
|---|---|
| `/admin` | dashboard: counts (active tournaments, players, games) + quick links |
| `/admin/games` | list + create/edit/delete games |
| `/admin/players` | CRUD players |
| `/admin/teams` | CRUD teams + manage members |
| `/admin/formats` | CRUD format presets (pick kind + set params) |
| `/admin/tournaments` | list + create/edit tournament (pick game, format, mode, status, prize, dates) |
| `/admin/tournaments/[id]/entries` | register players/teams into a tournament |

## 7. Auth

- Neon Auth (Stack) for login.
- Admin determined by a role/permission flag (exact mechanism verified against installed SDK `.d.ts` + official docs at implementation time).
- `middleware.ts` guards `/admin/**`: unauthenticated → login; authenticated non-admin → 403/redirect.
- Login UI: reuse/adapt existing `autentificare` page where sensible.

## 8. Error handling

- Server Actions validate input (required fields, enum membership, unique slug). Return typed `{ ok: false, error }` on failure; forms surface inline messages.
- DB constraint violations (unique slug, FK, the entry CHECK) caught and mapped to friendly messages.
- Delete guarded: deleting a game/format referenced by tournaments is blocked with an explanatory error (or soft-handled), not a raw FK crash.

## 9. Testing

- Repository query functions and Server Action validation are unit-testable against a test Neon branch (Neon supports branch-per-test).
- Seed script idempotency checked.
- Manual smoke per admin route (create → appears in list → edit → delete) before each phase is called done.

## 10. Phasing (each = own implementation plan)

1. **Foundation** — deps, `schema.ts`, Drizzle client, migrations, seed, repository layer; swap public pages (`turnee`, `live`, home components) to read from the repo layer. Bracket page keeps reading `data.ts` until Phase 4.
2. **Auth** — Neon Auth wiring, login flow, admin-role gate + `middleware.ts` on `/admin`.
3. **Admin CRUD** — all routes in §6, with Server Actions, validation, and the existing visual style.

**Out of scope (this spec):** brackets/matches, auto-advance, score entry (Phase 4); blog admin; public-facing registration by end users.

## 11. Open items for implementation

- Confirm Neon project/branch to target (user has existing Neon usage; pick or create a `blghub` project).
- Confirm Neon Auth admin-role mechanism against installed SDK.
