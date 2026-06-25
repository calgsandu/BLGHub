# blghub — Handoff (pentru sesiune nouă)

**Proiect:** blghub — platformă esports Moldova. Next.js **16.2.6** (Turbopack, React 19, Tailwind 4), Drizzle + Neon, Neon Auth.
**Locație:** `~/Programare/Work/blghub` · **Branch:** `feat/admin-panel` (NEmerged în `main`, intenționat).
**Neon project:** `blghub` = `raspy-salad-98235862` (us-east-1, pg17). Secrete în `.env.local` (gitignored): `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `ADMIN_EMAILS=calugareanusandu@gmail.com`.

> ⚠️ AGENTS.md: acest Next.js are breaking changes vs training data — citește `node_modules/next/dist/docs/` înainte de cod Next-specific.

## Cum rulezi
- Package manager: **corepack pnpm 11.5.0** (shell-ul). `node_modules/.bin/<tool>` pt rulări non-TTY (vitest, next, tsx, drizzle-kit).
- Dev: `pnpm dev` (sau `node_modules/.bin/next dev`). **Restart dev server proaspăt periodic** — după multe editări/HMR, server-action-urile dau „unexpected response from server / (stale)" în browser (staleness Turbopack, NU bug).
- DB scripturi: `tsx --env-file=.env.local ...` (dotenv config rulează prea târziu vs importuri hoisted).
- Teste: `node_modules/.bin/vitest run`. Build: `node_modules/.bin/next build`.

## Admin
- Login: `/autentificare` → `calugareanusandu@gmail.com` / parolă în `.git/sdd/admin-password.txt` (`BLG--6jpPlTqimwZ`).
- Google OAuth merge (proxy + sameSite lax — vezi `src/proxy.ts`).
- Gate: `requireAdmin()` în `src/app/admin/layout.tsx` (allowlist `ADMIN_EMAILS`). **REGULĂ: fiecare Server Action din admin începe cu `await requireAdmin()`; fără `route.ts` sub `/admin`.**

## Ce e GATA (toate pe `feat/admin-panel`, reviewed + verificate)
- **Faza 1** — DB Neon+Drizzle, schema (games/players/teams/team_members/tournament_formats/tournaments/tournament_entries), seed din vechiul `data.ts`, repository layer (`src/app/lib/db/queries/*`), paginile publice citesc din DB (toate rutele DB = `force-dynamic`).
- **Faza 2** — Neon Auth login + gate admin.
- **Faza 3** — Admin CRUD: `/admin/{games,formats,players,teams,tournaments}` + `/admin/tournaments/[id]/entries`. Primitive partajate `src/app/admin/ui.tsx`, validare `src/app/lib/admin/validation.ts`.
- **Redesign admin** — shell propriu (sidebar+topbar), design system `src/app/admin/admin.css` pe brand; nav/footer public ascunse pe `/admin`.
- **Faza 4 / Sub-proiect A** — Motor bracket + single elimination:
  - Tabele `matches` + `match_participants` (migrație `drizzle/0001`).
  - Motor pur pluggable: `src/app/lib/tournament/engine/` (`types.ts`, `single-elim.ts` + 7 teste TDD, `index.ts` registry).
  - Service: `src/app/lib/tournament/service.ts` — `generateBracket` (seed→arbore, bye auto), `recordMatchResult` (scor→câștigător→auto-avansare, campion la finală).
  - UI: `src/app/admin/tournaments/[id]/bracket/` (generezi, scor inline, arbore). Link „Bracket" în lista turnee.
  - Verificat live: Aurochs League, 4 echipe → scor semifinală → câștigătorul urcă automat în finală.
- **Faza 4 / Sub-proiect C** — Tournament Workspace (commits `79238cf`→`f106628`):
  - Spec `docs/superpowers/specs/2026-06-25-tournament-workspace-design.md` + plan `docs/superpowers/plans/2026-06-25-tournament-workspace.md`.
  - Shell cu taburi nested-route sub `admin/tournaments/[id]/`: `layout.tsx`+`WorkspaceTabs.tsx`, segmente `setup/` (editul mutat), `participants/` (înscrieri + **seeding drag-drop @dnd-kit** → `reseedEntries`), `bracket/` (BracketView extras, banner campion), `live/` (placeholder pt D), `results/` (read-only, `deriveStandings`). `[id]/page.tsx` redirect → setup.
  - Helperi puri TDD: `src/app/lib/tournament/workspace.ts` (`computeReseed`, `deriveStandings`) + 6 teste.
  - **Scope C (blocat):** doar tree view (table renderer = B); slot overrides amânate; fără schema nouă.
  - **Verificat:** 25 teste pass, tsc sursă curat, dev server pornește, toate 5 rutele compilează + gate admin redirect la `/autentificare`. Verificarea **interactivă** (drag-drop persist, scoring auto-avansare, banner) NU e făcută — necesită login admin (parolă) pe care agentul nu-l poate tasta. De confirmat la prima rulare logată.
  - Preview: `.claude/launch.json` (`blghub`, `pnpm dev` :3000).
- **Faza 4 / Sub-proiect D** — Live + comentarii + polling public (commits `a934cd0`→`99f88a7`):
  - Spec `docs/superpowers/specs/2026-06-25-live-commentary-design.md` + plan `docs/superpowers/plans/2026-06-25-live-commentary.md`.
  - **Schema:** tabel `commentary` + enum `commentary_kind` (migrația `0002_shocking_gauntlet.sql`, **aplicată pe Neon**).
  - Helperi puri TDD: `src/app/lib/tournament/live.ts` (`youtubeIdFromUrl`, `liveStageLabel`, `groupPublicBracket`) + 9 teste. **Bug prins de test:** „Semifinale" conține „final" → `liveStageLabel` folosește `/(^|[^a-z])final/i`.
  - Queries: `src/app/lib/db/queries/live.ts` (`getLiveMatches`, `getCommentaryForMatch/Tournament`, `getPublicBrackets`).
  - **Admin = tab Live workspace** (consola globală `/admin/live` amânată): `live/{page,actions,MatchLiveCard}.tsx` — toggle live, stream URL, comentarii play-by-play per meci. Actions: `setMatchLive/setMatchStream/addCommentary/deleteCommentary`.
  - **Polling:** `src/app/components/Poller.tsx` (`router.refresh()` la 5s) montat pe `/live` + `/bracket`.
  - **Public cablat la DB:** `/live` (meciuri status=live + embed YouTube din `streamUrl` + panou comentarii, CSS în `live/live.css`) și `/bracket` (`getPublicBrackets`). `data.ts` `LIVE_MATCHES`/`BRACKETS` nemaifolosite acolo.
  - **Verificat live end-to-end:** 34 teste pass, tsc curat; `/bracket` randează bracket-ul real al T26, `/live` empty state OK; am injectat temporar un meci live + 2 comentarii în DB → `/live` a afișat embed + play-by-play cu stilurile pe kind, apoi **revert** (DB curat). Fluxul admin interactiv (din UI) tot necesită login.

## Ce URMEAZĂ (Faza 4, ordinea aprobată — vezi specul)
**Spec platformă:** `docs/superpowers/specs/2026-06-21-tournament-platform-design.md` (viziune + IA + model date + decompunere A–E + detaliu A).

Ordinea: **A ✅ → C ✅ → D ✅ → B1 ✅ → B2 → E**
- **C ✅ / D ✅** — vezi mai sus.
- **B1 ✅ — Tier 1 motoare** (commits `59952b0`→`a12d69a`; spec `…/specs/2026-06-26-format-engines-tier1-design.md`, plan `…/plans/2026-06-26-format-engines-tier1.md`):
  - **`double_elim`** (tree, `engine/double-elim.ts`): winners+losers+grand final upfront, rutare loser via `loserNextMatchKey`. LB = perechi minor/major, pairing pozițional (fără crossover). TDD incl. invariant „niciun slot-țintă alimentat de 2 surse" (N=4/8/16).
  - **`round_robin`** (table, `engine/round-robin.ts`): circle method, egaluri permise.
  - **`br_points`** (table, `engine/br-points.ts`): R lobby-uri × N jucători, plasament→puncte (default `[10,8,6,5,4,3,2,1]`).
  - **`engine/standings.ts`**: `roundRobinStandings` (3/1/0) + `brPointsStandings` (sumă puncte). TDD.
  - **Service generalizat** (`service.ts`): folosește motorul REAL al turneului (înainte hardcoda single_elim — bug reparat), avansare loser, `recordLobbyResult(matchId, placements)` (cale N-jucători), `maybeSetStandingsChampion` (campion = rank-1 când toate done, pt formate table).
  - **UI:** `BracketView` ramifică tree (secțiuni winners/losers/final) vs table (listă meciuri/lobby + tabel clasament); `LobbyResultForm` (input plasament/participant); `recordLobbyAction`; Results tab arată clasament pt formate group. `MatchView` + extins cu `placement`/`points`.
  - **Verificat live end-to-end** (script tsx izolat, temp tournaments, apoi cleanup): double_elim generează 3WB+2LB+1GF și se joacă complet la 1 campion; round_robin clasament 3/1/0 corect; br_points puncte însumate corect. 54 teste pass, tsc curat. DB lăsat curat (T25/T26 neatinse).
- **B2 — motoarele cu extensie de interfață**: `swiss` (pairing rundă-cu-rundă → cere `generateNextRound`), `groups_ko` (grupe→KO, seeding two-phase). Cer schimbare de interfață, separate intenționat.
- **E — Blog admin**: tabel `posts` (specul §4), CRUD → `/blog` public. `POSTS` încă static în `data.ts`.

**Decizii blocate:** polling (nu websockets); toate 6 formate prin motor pluggable; comentarii play-by-play per meci; drag-drop `@dnd-kit`.

## Date de test în DB (poți șterge/regenera)
- Tournament 26 (Aurochs League, single_elim): 4 echipe înscrise + bracket generat cu o semifinală jucată.
- Tournament 25 (BLG Open Cup, double_elim): 4 echipe înscrise, fără bracket (double_elim = Sub-proiect B).

## Workflow
Brainstorm → spec (`docs/superpowers/specs/`) → plan → implementare (TDD pe logica pură). Sub-proiectul A a fost implementat direct (specul detaliat = plan). Pentru C/D/B/E: scrie plan scurt sau implementează direct din spec.
