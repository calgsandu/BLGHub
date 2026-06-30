# Conturi, echipe și înscriere legată de cont — design

Data: 2026-06-30
Proiect: blghub (Next.js, Drizzle, Neon Auth / Better Auth proxy)

## Problema

Conturile Neon Auth sunt o insulă: nu-s legate de `players`, `teams`,
`registrations`. Înscrierea la turneu e anonimă (formular cu date de contact
scrise manual) → nu știe cine ești, deci pagina de cont nu poate arăta
"turneele mele / punctaj / clasament". `players` și `teams` se creează abia când
adminul aprobă o înscriere, și de fiecare dată se inserează rânduri noi
(duplicate). Denumirea `/inregistrare` (= înscriere la turneu) se ciocnește
conceptual cu "creare cont".

## Decizii (confirmate la brainstorming)

1. **Cont = jucător (1:1).** La signup se creează un rând `players` legat prin
   `userId`. Istoric turnee, puncte, clasament, premii curg din acel player.
2. **Echipe persistente + invitații.** Căpitanul deține echipa în contul lui,
   invită membri (conturi existente). Echipa există independent de turnee; o
   înscrii ca întreg.
3. **Înscriere cu login obligatoriu, flux scurt.** Solo = buton "Participă"
   precompletat din profil. Team = alegi una din echipele tale. Formularul
   anonim se scoate.
4. **Admin rămâne pe `ADMIN_EMAILS` allowlist.** Adminul e un user cu email în
   listă; primește în plus link de admin. Fără coloană `role`, fără migrare
   pentru asta. Adminul are și cont/dashboard normal și se poate înscrie ca
   oricine.

## 1. Model de date (o migrare Drizzle)

| Tabel | Coloane noi | Rol |
|---|---|---|
| `players` | `userId text unique`, `email text unique`, `phone text`, `discord text` | leagă contul Neon Auth (1:1); email/discord/phone = contact la înscriere, din profil |
| `teams` | `captainPlayerId int → players` | proprietarul echipei |
| `teamMembers` | `role text` (captain/player/sub, default player), `status text` (invited/active, default active) | invitații + rol în roster |
| `registrations` | `userId text`, `playerId int → players`, `teamId int → teams` | înscrierea știe cine ești → la aprobare refolosește player/team existent |

Note:
- `players.userId` / `players.email` nullable (jucătorii istorici n-au cont).
- Coliziuni de email: `email` e unique; la signup, dacă există deja un player cu
  acel email (legat manual de admin), se leagă de el în loc de insert nou.
- `teamMembers` PK rămâne `(teamId, playerId)`. Invitatul trebuie să aibă deja
  cont (e player) — invitare email neînregistrat = în afara v1.

## 2. Rute

- **`/autentificare`** — login + signup în taburi. Auth de cont.
  - signup: `auth.signUp.email` → la succes insert/legare `players {userId, email, name}`.
  - login: `auth.signIn.email` → redirect `/cont` (nu `/admin`; adminul navighează singur).
- **`/cont`** — dashboard (requireUser): profil · turneele mele · echipele mele ·
  puncte & loc în clasament · premii. Link "Admin" doar dacă `isAdminEmail`.
- **`/cont/echipe`**, **`/cont/echipe/[id]`** — creează echipă, invită membri,
  gestionează roster, acceptă/refuză invitații.
- **`/turnee/[slug]/inscriere`** — înscriere (requireUser, flux scurt). Buton de
  pe pagina turneului declanșează asta.
- **`/inregistrare`** — șters / redirect 308 la `/turnee`.

## 3. Fluxuri

### Signup
`auth.signUp.email(email, password, name)` → la succes, server action inserează
sau leagă rândul `players`. proxy middleware OAuth deja configurat.

### Înscriere solo
requireUser → asigură player → `registration {userId, playerId, mode:"solo",
captainName: player.name, contactEmail: account email, contactDiscord/phone din
profil, roster:[{nickname, role:"captain"}]}`, status `pending`.

### Înscriere team
requireUser → căpitanul alege una din echipele unde e `captainPlayerId` → roster
= membri `active` → `registration {userId, teamId, mode:"team", teamName,
roster}`, status `pending`. Validare: doar căpitanul poate înscrie echipa.

### Aprobare admin (modificare a fluxului existent)
`approveRegistration` refolosește `reg.playerId` / `reg.teamId` dacă există →
creează direct `tournament_entry`. Doar dacă lipsesc (înscrieri vechi/legacy)
cade pe comportamentul actual (creează player/team din roster). Elimină
duplicarea de players/teams la fiecare aprobare.

### Invitație echipă
Căpitanul invită după email → caut `players.email` → dacă există, insert
`teamMember {status:"invited", role}`; dacă nu, eroare "userul trebuie să aibă
cont". Invitatul vede invitația în `/cont` → acceptă (`status:"active"`) sau
refuză (delete). Doar căpitanul poate invita/scoate membri.

## 4. Dashboard `/cont`

- **Turneele mele:** `registrations` ale userului (cu status pending/approved/
  rejected) + `tournament_entries` unde apare player-ul/echipele mele.
- **Puncte & clasament:** `playerRankingPoints` ale player-ului meu → total +
  poziția din ranking service existent (`lib/ranking/service`).
- **Premii:** turnee cu `winnerPlayerId`/`winnerTeamId` = al meu, sau apariții pe
  podium / placement 1–3.
- **Profil:** editează name, discord, phone, faceitNickname.

## 5. Nav (`SiteNav`)

- Delogat: "Autentificare" + CTA "Înscrie-te" → `/turnee`.
- Logat: "Contul meu" → `/cont` (+ badge invitații în așteptare, opțional).
- Server-side: nav citește sesiunea pentru a alege varianta.

## Out of scope (YAGNI — adaug la cerere)

- Coloană `role` în DB pentru admin.
- Invitație pe email neînregistrat (cu link de signup).
- Notificări (email/Discord) pentru invitații și aprobări.
- Transfer căpitan / ștergere echipă cu reasignare.
- Editare înscriere după trimitere.

## Verificare

- Migrarea aplică curat pe DB live (deja seeded — vezi memoria: `db:seed` șterge
  rânduri, NU rula seed; doar `drizzle-kit` push/migrate).
- Test: signup creează exact un player legat; al doilea signup cu același email
  legat de player istoric leagă, nu duplică.
- Test: aprobare cu `reg.playerId` setat NU creează player nou (refolosește).
- Test: doar căpitanul poate înscrie/invita pentru echipa lui.
