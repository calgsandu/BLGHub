# Platform Elevation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ridică blghub la nivel de platformă: înscrieri cu stări + invite link + check-in + waitlist, conturi legate (FACEIT nickname verify, Discord OAuth), stats CS2, pagini publice jucători, turnee cu tabs.

**Architecture:** Registration devine o mașină de stări (`draft → complete → pending → approved/waitlisted → checked_in/no_show`) cu roster în tabel dedicat `registration_slots`, populat self-service prin invite token. Logica pură (tranziții, slug, eligibilitate, waitlist) trăiește în module testabile fără DB; acțiunile server le orchestrează.

**Tech Stack:** Next.js 16 (App Router, server actions), Drizzle + Neon Postgres, Neon Auth beta (Better Auth proxy), FACEIT Data API v4, Vitest, Tailwind v4 + CSS custom CRT/arcade.

## Global Constraints

- Stil existent CRT/arcade (violet phosphor, HUD corners); fără eyebrow-uri deasupra headingurilor; page-hero sub = 1 linie; audit 390px la final.
- Texte UI în română, ton existent.
- `pnpm test` (vitest run) verde la fiecare commit; `pnpm build` verde la final de fază.
- Migrații prin `pnpm db:generate` + `pnpm db:migrate`. NU `db:seed` (șterge date admin).
- Path-uri DB relative după modelul existent (`../../lib/db/...`).
- Commit după fiecare task, mesaje conventional commits.

---

## Faza 1 — DB + mașina de stări

### Task 1: Schema + migrație

**Files:** Modify `src/app/lib/db/schema.ts`; generated migration în `drizzle/`.

- [ ] Adaugă în `schema.ts`:
  - enum `registrationState`: `["draft","complete","pending","approved","rejected","waitlisted","checked_in","no_show"]`
  - `players`: `faceitId: text("faceit_id").unique()`, `slug: text("slug").unique()`
  - `registrations`: `state: registrationState("state").notNull().default("pending")` (default pending pt. compat istoric), `inviteToken: text("invite_token").unique()`, `waitlistPosition: integer("waitlist_position")`, `checkedInAt: timestamp("checked_in_at",{withTimezone:true})`
  - `tournaments`: `checkinOpensAt`, `checkinClosesAt`, `rosterLockAt` (timestamptz), `requireFaceitLinked: boolean().notNull().default(false)`, `minFaceitLevel: integer()`, `rosterMin: integer()`, `rosterMax: integer()`, `subsMax: integer()`
  - tabel nou `registrationSlots`: `id serial PK`, `registrationId FK cascade`, `role text enum captain|player|sub default player`, `playerId FK set null`, `userId text`, `nickname text`, `faceitNickname text`, `faceitElo integer`, `faceitLevel integer`, `discord text`, `confirmedAt timestamptz`, `createdAt timestamptz defaultNow`
  - export tipuri `RegistrationSlot`, `NewRegistrationSlot`
- [ ] `pnpm db:generate` → verifică SQL-ul generat
- [ ] `pnpm db:migrate` pe DB live
- [ ] Backfill într-un script one-off (`scripts/backfill-elevation.ts`, tsx): `registrations.state = status` pt. rândurile existente; `players.slug` din gamertag/nume kebab-case cu sufix `-2`, `-3` la coliziune. Rulează cu `pnpm tsx --env-file=.env.local scripts/backfill-elevation.ts`.
- [ ] Commit.

### Task 2: Mașina de stări (pură, TDD)

**Files:** Create `src/app/lib/tournament/registrationState.ts`, `src/app/lib/tournament/registrationState.test.ts`.

**Produces:** `type RegState`, `canTransition(from: RegState, to: RegState): boolean`, `nextAfterApproval(slotsAvailable: boolean): "approved"|"waitlisted"`, `isRosterComplete(confirmed: number, min: number): boolean`.

- [ ] Test failing: tranziții valide (`draft→complete`, `complete→pending`, `pending→approved`, `pending→rejected`, `pending→waitlisted`, `waitlisted→approved`, `approved→checked_in`, `approved→no_show`), invalide (`draft→approved`, `checked_in→draft`, `rejected→*`).
- [ ] Implementare minimă: map `Record<RegState, RegState[]>`.
- [ ] `pnpm test` verde. Commit.

### Task 3: Slug jucători (pur, TDD)

**Files:** Create `src/app/lib/players/slug.ts` + `slug.test.ts`.

**Produces:** `playerSlug(base: string, taken: Set<string>): string` — kebab-case, diacritice normalizate, sufix numeric la coliziune, fallback `"player"` pt. input gol.

- [ ] Test: `"Andrei Șerban" → "andrei-serban"`, coliziune → `"andrei-serban-2"`, `"" → "player"`.
- [ ] Implementare (normalize NFD + regex). Test verde. Commit. (Backfill-ul din Task 1 importă funcția asta — scrie Task 3 înaintea rulării backfill-ului dacă se execută în ordine strictă; altfel rulează backfill după Task 3.)

## Faza 2 — Cont: FACEIT + Discord + stats

### Task 4: FACEIT stats client

**Files:** Modify `src/app/lib/faceit/client.ts` (+ `types.ts`); test `client.test.ts` extins.

**Produces:** `getCs2Stats(faceitId: string): Promise<FaceitCs2Stats | null>` unde `FaceitCs2Stats = { matches: number; winRate: number; kd: number; hsPercent: number }` — din `GET /players/{id}/stats/cs2` (`lifetime` fields: `Matches`, `Win Rate %`, `Average K/D Ratio`, `Average Headshots %`). Parser pur separat: `parseCs2Stats(lifetime: Record<string,string>)` — testabil fără fetch.

- [ ] Test parser cu payload FACEIT real (stringuri numerice). Implementare. Verde. Commit.

### Task 5: Legare FACEIT (verify nickname)

**Files:** Create `src/app/cont/FaceitCard.tsx`; modify `src/app/cont/actions.ts`, `src/app/lib/db/queries/account.ts`, `src/app/cont/page.tsx`.

**Produces:** server actions `lookupFaceit(nickname)` → `{ found?: { nickname, avatar, country, elo, level } , error? }`; `linkFaceit(nickname)` → verifică din nou, salvează `faceitId/faceitNickname/faceitElo/faceitSkillLevel` pe player; `unlinkFaceit()`; `refreshFaceit()` re-sync elo/level.

- [ ] Query `updatePlayerFaceit(playerId, data|null)` în account.ts.
- [ ] Card UI: input → preview (avatar, elo, level badge) → confirm; stare legată: nickname + elo + butoane Actualizează/Dezleagă. Stil form-card existent.
- [ ] Commit.

### Task 6: Legare Discord (OAuth linkSocial)

**Files:** Create `src/app/cont/ConnectionsCard.tsx`; modify `src/app/cont/actions.ts`, `src/app/cont/page.tsx`.

**Interfaces:** client `authClient.linkSocial({ provider: "discord", callbackURL: "/cont?linked=discord" })`; server `auth.listAccounts()` / `auth.accountInfo(...)` (Better Auth server methods pe instanța `auth`); server action `syncDiscordUsername()` — după redirect, citește contul discord legat, extrage username, salvează `players.discord`; `unlinkDiscord()` → `auth.unlinkAccount` + null pe player.

- [ ] ConnectionsCard: rând Discord (conectat: username + Dezleagă; neconectat: buton Conectează) + rând FACEIT (embeds FaceitCard sau separat vizual).
- [ ] `/cont?linked=discord` → efect: apel `syncDiscordUsername` (server action din client, o dată).
- [ ] Runtime check: dacă `auth.listAccounts`/`accountInfo` nu există pe instanță (beta), fallback: client `authClient.accountInfo({ accountId })` → trimite username la server action `saveDiscordUsername(username)` cu validare regex `^[a-z0-9._]{2,32}$`.
- [ ] Documentează în README secțiune scurtă: pași creare app Discord + config Neon dashboard + env.
- [ ] Commit.

### Task 7: Card stats CS2 în cont

**Files:** Create `src/app/cont/FaceitStatsCard.tsx` (server component); modify `src/app/cont/page.tsx`.

- [ ] Dacă `player.faceitId`: fetch `getCs2Stats` + afișează elo, level, meciuri, win rate, K/D, HS% în grid stat-uri stil CRT. Fără faceitId → CTA «Leagă FACEIT». Commit.

## Faza 3 — Înscrieri: flux unic + invite link

### Task 8: Redirect /inregistrare + ștergere flux vechi

**Files:** Delete `src/app/inregistrare/RegisterForm.tsx`, rescrie `src/app/inregistrare/page.tsx` ca `redirect("/turnee")` (din `next/navigation`), delete `src/app/inregistrare/actions.ts`; grep referințe (`RegisterForm`, `/inregistrare`) și repară linkuri.

- [ ] `pnpm build` verde. Commit.

### Task 9: Queries + actions enrollment (invite link)

**Files:** Create `src/app/lib/db/queries/enrollment.ts`; rescrie `src/app/turnee/[slug]/inscriere/actions.ts`.

**Produces:**
- `createEnrollment({ tournament, user, player, teamId? })` → registration `state: draft` (solo: direct `complete→pending` submit), `inviteToken: crypto.randomUUID()`, slots create din team_members (captain slot confirmat cu datele captain-ului; ceilalți neconfirmați cu nickname precompletat).
- `getEnrollmentForUser(tournamentId, userId)`, `getEnrollmentByToken(token)` (+ tournament join), `confirmSlot({ registrationId, slotIndex/slotId, player, user })` — scrie player data + `confirmedAt`; eligibilitate: dacă `tournament.requireFaceitLinked && !player.faceitId` → error; `minFaceitLevel` check.
- `submitEnrollment(registrationId)` — verifică `isRosterComplete` (min = `tournament.rosterMin ?? 5` team / 1 solo) → `state: pending` sau, dacă turneu plin (count approved ≥ maxSlots), rămâne pending (waitlist se decide la aprobare).
- Server actions: `startEnrollment`, `joinByToken`, `confirmMySlot`, `submitMyEnrollment`, `leaveSlot`.
- [ ] Teste (vitest, pure parts: eligibilitate `checkEligibility(tournament, player)` extras pur în `src/app/lib/tournament/eligibility.ts` + test). Commit.

### Task 10: Dashboard înscriere (UI)

**Files:** Rescrie `src/app/turnee/[slug]/inscriere/page.tsx` + `EnrollForm.tsx` → `EnrollmentDashboard.tsx`; create `src/app/turnee/[slug]/inscriere/join/[token]/page.tsx`.

- [ ] Page logic: fără user → redirect login cu `next`; user fără enrollment → start screen (alege echipă / solo / creează echipă link); cu enrollment → dashboard.
- [ ] Dashboard: timeline stări (draft→…→checked_in) stil HUD; grid slot-uri: avatar/nume/rol, badge-uri FACEIT ✓ Discord ✓, `confirmedAt` sau «așteaptă confirmarea»; copy invite link (`/turnee/[slug]/inscriere/join/[token]`); buton Trimite spre aprobare când complet; leave.
- [ ] Join page: arată turneul + echipa → «Confirmă-ți locul» (alege slot liber sau slotul cu nickname-ul tău) → `joinByToken`; datele vin din profilul propriu; dacă FACEIT necesar și nelegat → CTA spre /cont.
- [ ] Mobile 390px OK. Commit.

## Faza 4 — Check-in + waitlist

### Task 11: Logică pură + queries

**Files:** Create `src/app/lib/tournament/checkin.ts` + test; modify `src/app/lib/db/queries/enrollment.ts`.

**Produces:** `checkinWindow(t): { opensAt, closesAt } | null` (explicit sau derivat: start−60min → start−15min), `isCheckinOpen(t, now)`, `resolveNoShows(regs, now)` (pur); queries `checkInRegistration(id)`, `promoteFromWaitlist(tournamentId)` — primul `waitlisted` după `waitlistPosition` → `approved` (+ entry), `assignWaitlist(tournamentId, regId)`.
- [ ] Aprobarea admin (există în `src/app/lib/admin/` sau actions admin registrations — găsește `approveRegistration`) devine: slots libere? → approved + entry : → waitlisted + poziție.
- [ ] Teste pure verzi. Commit.

### Task 12: Check-in UI + no-show sweep

**Files:** Modify dashboard înscriere (buton Check-in când `isCheckinOpen`), `src/app/cont/page.tsx` (banner check-in pt. înscrieri approved cu fereastră deschisă), pagina turneului (`/turnee/[slug]`) — countdown check-in.

- [ ] No-show: la citirea listelor (lazy sweep în query-ul de bracket/admin) sau buton admin «Închide check-in» → `resolveNoShows` + `promoteFromWaitlist`. Ponytail: buton admin, nu cron.
- [ ] Commit.

## Faza 5 — Pagini jucători

### Task 13: /jucatori listă

**Files:** Create `src/app/jucatori/page.tsx`; query `src/app/lib/db/queries/players.ts` → `getPublicPlayers(search?)` (userId non-null sau cu entries; name/gamertag ilike).

- [ ] Grid carduri: BlgAvatar, nume/gamertag, badge elo/level dacă are FACEIT, link profil. Căutare prin `?q=` (form GET, fără JS). Commit.

### Task 14: /jucatori/[slug] profil public

**Files:** Create `src/app/jucatori/[slug]/page.tsx`; queries: `getPlayerBySlug`, refolosește account queries pt. echipe/turnee/puncte/premii după playerId (extrage variante publice în `queries/players.ts`).

- [ ] Layout: header profil (avatar, nume, țară, tag echipe), stats FACEIT (FaceitStatsCard refolosit cu prop faceitId), turnee jucate + rezultate, puncte clasament. `notFound()` pt. slug inexistent. Metadata title dinamic. Commit.

## Faza 6 — Turnee tabs + live + seeding

### Task 15: /turnee tabs

**Files:** Modify `src/app/turnee/page.tsx`; query nou `getTournamentsByPhase()` → `{ active, upcoming, past }` (active = status live/ongoing sau are meciuri live; upcoming = open/closing cu startsAt viitor; past = past).

- [ ] Tabs prin `?stare=` (link-uri, server-rendered, fără client state). Cardurile active: meciuri live din `queries/live.ts`, link bracket + `/live/[id]`, bară sloturi ocupate/max, countdown check-in. Commit.

### Task 16: Seeding pe elo (admin)

**Files:** Modify generarea bracket admin (găsește în `src/app/admin/tournaments` / `src/app/lib/tournament/`): opțiune «Seed după elo» — sortează entries după media `faceitElo` a slot-urilor confirmate (fallback 0). Pur: `seedByElo(entries: {id, avgElo}[]): ordered ids` + test.

- [ ] Commit.

### Task 17: Final

- [ ] `pnpm test` + `pnpm build` verzi. Audit vizual 390px pe: /turnee, /turnee/[slug]/inscriere, join page, /cont, /jucatori, /jucatori/[slug]. Fix-uri. Commit final.
