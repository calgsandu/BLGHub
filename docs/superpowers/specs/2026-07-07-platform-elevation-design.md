# Platform Elevation — înscrieri, cont, jucători, turnee

**Data:** 2026-07-07 · **Branch:** redesign/crt-arcade
**Scop:** transformă blghub din „formular + listă" într-o platformă de turnee la nivelul start.gg / FACEIT / Battlefy: roster self-service prin invite link, check-in, waitlist, conturi legate (Discord OAuth + FACEIT verificat), statistici CS2, profiluri publice de jucători, hub de turnee active.

Referințe pattern-uri: start.gg (entrant = snapshot point-in-time, Manage Registration cu deadline), FACEIT (premade teams, invite links, check-in de căpitan, substitution phase), Battlefy (check-in window 15–60 min, waitlist cu promovare automată, seeding pe puncte), Challengermode (player profiles + team finder).

---

## 1. Înscrieri — flux unic, roster self-service

### 1.1 Unificare
- `/inregistrare` → redirect permanent (308) către `/turnee`. `RegisterForm.tsx` + `src/app/inregistrare/actions.ts` se șterg.
- Fluxul unic: `/turnee/[slug]/inscriere`, autentificare obligatorie (neautentificat → `/autentificare?next=/turnee/[slug]/inscriere`).

### 1.2 Modelul: înscrierea e o entitate vie
O înscriere (registration) nu mai e un formular trimis o dată, ci un obiect cu stări:

```
draft → complete → pending → approved → checked_in
                          ↘ rejected
              (waitlisted între pending și approved când turneul e plin)
```

- **draft:** căpitanul a pornit înscrierea; roster incomplet.
- **complete:** toate sloturile minime confirmate → submit (automat sau manual de căpitan) → pending.
- **pending:** în review admin (fluxul de aprobare existent rămâne).
- **approved:** primește entry în turneu (logica existentă `approvedEntryId`).
- **waitlisted:** aprobat dar fără slot liber; poziție în coadă; promovare automată la eliberare de slot.
- **checked_in:** confirmat prezent în fereastra de check-in.
- **rejected:** cu motiv (există deja `rejectReason`).

### 1.3 Roster prin invite link (feature-ul central)
- Căpitanul pornește înscrierea: alege echipa lui existentă (roster pre-populat din `team_members`) sau creează echipă inline.
- Sistemul generează **token unic de invitație** per înscriere → link `join`.
- Colegul deschide linkul, se loghează cu contul lui, își **confirmă singur slotul**: datele vin din profilul lui (nume, FACEIT ✓ dacă e legat, Discord ✓ dacă e legat) — nu le mai scrie căpitanul de mână.
- Roster slots au **rol**: `captain | player | sub`. Mărimea rosterului vine din configurarea turneului (min/max titulari, max rezerve).
- **Dashboard-ul înscrierii** (`/turnee/[slug]/inscriere` după creare) arată: sloturi ocupate/libere, cine a confirmat, badge-uri de verificare (FACEIT ✓ / Discord ✓), linkul de invitație (copy), starea curentă pe un timeline vizual CRT/arcade.
- Roster = snapshot: la aprobare datele slot-urilor se îngheață (pattern start.gg); modificări doar până la `roster_lock` (= start turneu sau deadline setat de admin).
- Solo mode: același flux fără invite link — un singur slot, pre-completat din profil, submit direct.

### 1.4 Check-in
- Pe turneu: `checkinOpensAt` / `checkinClosesAt` (setate de admin; tipic 60 min → 15 min înainte de start).
- În fereastră: buton «Check-in» pentru căpitan (sau jucătorul solo) — în `/cont` și pe pagina turneului.
- La închidere: înscrierile approved fără check-in trec `no_show` (nu intră în bracket); sloturile eliberate promovează waitlist-ul.

### 1.5 Waitlist
- `maxSlots` atins → înscrierile noi intră `waitlisted` cu `waitlistPosition`.
- Slot eliberat (reject, retragere, no-show) → prima din coadă devine approved + notificare în cont.

### 1.6 Eligibilitate automată
- Turneul poate cere: `requireFaceitLinked` (bool), `minFaceitLevel` (int, opțional).
- Verificat la confirmarea fiecărui slot, nu manual de admin. Slot neeligibil = marcat vizibil în dashboard, blochează `complete`.

### 1.7 Admin
- Review-ul existent rămâne; în plus: vezi starea rosterului per slot, seeding automat opțional pe **elo mediu FACEIT** al echipei la generarea bracketului.

## 2. Cont — conturi legate + statistici

### 2.1 Discord (OAuth real)
- Card «Conturi conectate» în `/cont`: `linkSocial({ provider: "discord" })` din Neon Auth (`linkSocial` / `listAccounts` / `unlinkAccount` — verificate în `.d.mts` instalat, `@neondatabase/auth 0.4.1-beta`).
- După linkare: server action citește username-ul Discord (token stocat → `GET /users/@me`) → `players.discord`.
- Unlink posibil; șterge username-ul sincronizat.
- **Prerechizit user:** app Discord (client id/secret) configurată în Neon dashboard. Pași documentați la implementare.
- Atenție memoriei de proiect: OAuth Neon Auth cere proxy middleware (`proxy.ts` există deja în root) + `sameSite: lax`.

### 2.2 FACEIT (verificare nickname)
- Card FACEIT: input nickname → preview live de pe Data API (`getPlayerByNickname`: avatar, elo, skill level, țară) → confirmare → salvăm `players.faceitId` (nou) + nickname + elo + level.
- Buton «Actualizează» → re-sync elo/level.
- FACEIT nu e provider OAuth în Neon Auth → nickname-verify e calea; upgrade ulterior la FACEIT Connect posibil fără schimbare de schemă (avem `faceitId`).

### 2.3 Statistici CS2
- Card stats în `/cont` + pe profilul public: elo, level, meciuri, win rate, K/D, HS% din `GET /players/{faceitId}/stats/cs2` (Data API v4, `revalidate: 600` — pattern-ul existent din `src/app/lib/faceit/client.ts`).
- FACEIT nelegat → card cu CTA «Leagă FACEIT».

## 3. Pagini publice jucători
- `/jucatori` — grid cu căutare (nume/gamertag), badge elo/level, avatar. Doar jucători cu cont (`userId` non-null) sau prezență în turnee.
- `/jucatori/[slug]` — profil public: avatar, nume, gamertag, țară, echipe, turnee jucate (entries), puncte clasament, premii, stats FACEIT dacă e legat.
- `players.slug` nou: unic, generat din gamertag/nume (kebab-case, sufix numeric la coliziune), backfill în migrație.

## 4. Turnee — tabs + live
- `/turnee` cu tabs **Active / Viitoare / Încheiate** prin search param (`?stare=active|viitoare|incheiate`), fără rută nouă.
- Cardurile turneelor active: meciuri live (din `matches` cu `status = live`), link direct bracket + `/live/[id]`.
- Card cu progress: sloturi ocupate / max, countdown la check-in dacă fereastra urmează.

## 5. Schimbări DB (migrație drizzle)

```
players:        + faceit_id text unique
                + slug text unique (backfill)
registrations:  + state enum: draft|complete|pending|approved|rejected|waitlisted|checked_in|no_show
                  (status existent rămâne pt. compat; state devine sursa de adevăr, backfill din status)
                + invite_token text unique
                + waitlist_position integer
                + checked_in_at timestamptz
registration_slots (tabel nou):
                id, registration_id FK cascade, role captain|player|sub,
                player_id FK (null până confirmă), user_id, nickname, faceit_nickname,
                faceit_elo, faceit_level, discord, confirmed_at, created_at
                (rosterul jsonb existent rămâne pt. înscrierile istorice; cele noi folosesc slots)
tournaments:    + checkin_opens_at, checkin_closes_at timestamptz
                + roster_lock_at timestamptz
                + require_faceit_linked boolean default false
                + min_faceit_level integer
                + roster_min, roster_max, subs_max integer (defaults per mode)
```

## 6. Testare & calitate
- Vitest (existent): mașina de stări a înscrierii (tranziții valide/invalide), generare slug + coliziuni, verificare eligibilitate, promovare waitlist, expirare check-in, acțiune verificare FACEIT (fetch mockat).
- TDD la implementare.
- UI: stil CRT/arcade existent (violet phosphor, Chakra Petch/IBM Plex, HUD corners); fără eyebrow-uri; audit la 390px înainte de final.

## Ordine de implementare (faze)
1. **DB + mașina de stări** — migrație, queries, teste.
2. **Cont: legare FACEIT + Discord + stats** — deblochează eligibilitatea și pre-completarea.
3. **Înscrieri: flux unic + invite link + dashboard roster.**
4. **Check-in + waitlist.**
5. **/jucatori + /jucatori/[slug].**
6. **/turnee tabs + live cards + seeding admin.**

## În afara scopului (explicit)
- FACEIT Connect OAuth (aprobare externă; nickname-verify acoperă nevoia).
- Team Finder / LFT matchmaking (fază viitoare).
- Plăți / taxe de participare online.
- Substitution phase în timpul meciului (FACEIT-style); rezervele se gestionează doar până la roster lock.
