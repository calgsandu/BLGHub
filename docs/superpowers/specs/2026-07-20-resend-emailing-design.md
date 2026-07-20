# Experiență completă de email cu Resend — design

Data: 2026-07-20  
Proiect: BLG Hub (Next.js 16, React 19, Drizzle, Neon Postgres, Neon Auth)

## Obiectiv

BLG Hub trebuie să aibă o experiență completă și coerentă de email:

- emailuri de securitate pentru verificarea contului și resetarea parolei;
- emailuri tranzacționale pentru cont, echipe și turnee;
- formular de contact real, cu confirmare pentru expeditor;
- newsletter cu double opt-in, preferințe și dezabonare;
- livrare observabilă, idempotentă și rezistentă la retry;
- o cale clară de la testarea fără domeniu la expedierea din
  `BLG Hub <hello@blghub.md>` după cumpărarea și verificarea domeniului.

Resend este providerul unic de email. Neon Auth rămâne providerul de identitate,
dar folosește providerul Resend configurat în Neon Console pentru emailurile de
securitate.

## Decizii confirmate

1. Se includ atât emailurile tranzacționale, cât și newsletterele/broadcasturile.
2. Domeniul final va fi `blghub.md`; senderul și adresa principală de răspuns vor
   fi `hello@blghub.md`.
3. Până la verificarea domeniului se folosește modul de test Resend, configurat
   exclusiv prin variabile de mediu.
4. Newsletterul folosește double opt-in și link de dezabonare/preferințe în
   fiecare broadcast.
5. Se includ verificarea adresei de email și recuperarea parolei.
6. Neon Auth nu se migrează. Providerul său de email se configurează către
   Resend; aplicația folosește Resend SDK pentru toate celelalte emailuri.
7. Template-urile aplicației sunt React Email și rămân versionate în Git.

## 1. Arhitectură

### 1.1 Email hub server-side

`src/app/lib/email/` este singura suprafață din aplicație care comunică direct
cu SDK-ul Resend. Conține:

- configurarea validată (`RESEND_API_KEY`, sender, reply-to, origin);
- clientul Resend inițializat lazy, fără import-time failure în test/build;
- catalogul tipurilor de email și al subjecturilor;
- funcții de enqueue, procesare outbox și trimitere idempotentă;
- sincronizarea Contacts/Segments/Topics;
- verificarea și procesarea webhookurilor.

Server actions și serviciile de business nu construiesc payloaduri Resend. Ele
emit un eveniment tipizat în outbox după ce operația de business a reușit.

### 1.2 Template-uri

`emails/` conține un layout comun BLG Hub și template-uri React Email cu stiluri
inline, compatibile cu clienții majori și lizibile fără imagini. Identitatea
vizuală păstrează violetul CRT, dar evită efecte nepotrivite pentru email (fără
animații, scanlines sau contrast bazat pe glow).

Fiecare template oferă:

- preview text;
- titlu și CTA unic, clar;
- variantă text/plain;
- footer cu adresă de contact și motivul primirii mesajului;
- URL-uri absolute derivate din `NEXT_PUBLIC_SITE_URL`;
- copy în limba română.

### 1.3 Auth

Neon Auth continuă să emită și să valideze tokenurile de verificare/resetare.
În Neon Console se setează Resend ca provider de email. Aplicația implementează
UI-urile BLG Hub pentru:

- „verifică-ți emailul” și retrimiterea verificării;
- „am uitat parola” cu răspuns neutru, fără enumerarea conturilor;
- alegerea parolei noi din tokenul Neon Auth;
- stări de succes, token invalid și token expirat.

Nu se creează tokenuri paralele pentru auth și nu se ating direct hashurile de
parolă din schema `neon_auth`.

### 1.4 Marketing

Resend gestionează Contacts, un Segment `BLG Hub Newsletter` și un Topic public
`Turnee și rezultate`. Aplicația păstrează local dovada consimțământului și
starea double opt-in; un contact ajunge în segment numai după confirmare.

Broadcasturile se compun și se trimit din Resend Dashboard. Resend gestionează
footerul de dezabonare și pagina de preferințe. Codul aplicației nu implementează
un al doilea motor de broadcast.

## 2. Model de date

### `newsletterSubscriptions`

- `id`
- `email` normalizat, unique
- `status`: `pending | active | unsubscribed | suppressed`
- `confirmationTokenHash` nullable
- `confirmationExpiresAt` nullable
- `consentedAt` nullable
- `unsubscribedAt` nullable
- `source` (inițial `homepage`)
- `resendContactId` nullable
- `createdAt`, `updatedAt`

Tokenul brut nu se stochează. O nouă cerere invalidează tokenul anterior și
retrimite confirmarea numai în limitele rate limitului.

### `emailPreferences`

Un rând per player, cu preferințe pentru notificările neesențiale:

- invitații de echipă;
- actualizări de înscriere/turneu;
- remindere de check-in.

Emailurile de securitate, confirmările solicitate explicit și mesajele strict
necesare unei operațiuni nu pot fi dezactivate. Newsletterul rămâne separat și
este controlat de Resend Topic/unsubscribe.

### `emailOutbox`

- `id`
- `kind`
- `recipient`
- `payload` JSON tipizat la marginea aplicației
- `idempotencyKey` unique
- `status`: `pending | processing | sent | failed | cancelled`
- `attempts`, `nextAttemptAt`, `lastError`
- `resendEmailId` nullable, unique
- `createdAt`, `sentAt`, `updatedAt`

Outboxul decuplează mutațiile de business de disponibilitatea Resend. O eroare
de email nu anulează o invitație sau o înscriere deja salvată.

### `contactMessages`

- datele validate ale formularului (`name`, `email`, `topic`, `message`);
- `status`: `received | notified | failed`;
- timestamps și ID-urile outbox aferente.

Mesajul este păstrat pentru audit și retry. Emailul intern folosește
`replyTo` egal cu adresa expeditorului; utilizatorul primește separat o
confirmare fără a expune adrese interne.

### `publicActionRateLimits`

- `scope`: `newsletter | contact | auth-reset | auth-verification`;
- `fingerprintHash` obținut separat pentru emailul normalizat și IP;
- `windowStart`, `count`, `updatedAt`;
- unique pe `(scope, fingerprintHash, windowStart)`.

Un upsert atomic implementează ferestre fixe scurte fără serviciu extern. Rândurile
mai vechi de perioada de retenție sunt eliminate de același cron care procesează
outboxul. IP-ul brut nu se persistă.

### `emailWebhookEvents`

- `svixId` unique, folosit pentru deduplicarea livrărilor webhook;
- `type`, `providerCreatedAt`, `processedAt`;
- `resendEmailId` și `resendContactId` nullable pentru corelare.

Nu se păstrează body-ul integral al webhookului. Tabelul conține numai cheia de
idempotency și câmpurile necesare corelării.

## 3. Fluxuri

### 3.1 Newsletter double opt-in

1. Vizitatorul trimite emailul din homepage.
2. Serverul normalizează și validează emailul, aplică rate limit și face upsert
   cu `pending` plus token hash-uit cu expirare.
3. Outboxul trimite `newsletter-confirmation`.
4. Linkul `/newsletter/confirm?token=...` validează tokenul o singură dată.
5. Abonarea devine `active`; contactul este creat/actualizat în Resend, adăugat
   în Segment și înscris în Topic.
6. Pagina afișează o confirmare clară și link spre homepage.
7. Dezabonarea dintr-un Broadcast este gestionată de Resend și sincronizată
   local prin webhook.

Răspunsurile publice sunt idempotente: o adresă deja activă primește un mesaj
neutru, iar confirmarea repetată nu dublează contactul.

### 3.2 Contact

1. Formularul validează lungimi, topic allowlist și honeypot.
2. Se salvează `contactMessages`.
3. Se enqueue-uiesc două emailuri: notificare către `hello@blghub.md` și
   confirmare către utilizator.
4. UI-ul raportează succes numai după persistare, nu doar după un `setState`.
5. Dacă livrarea eșuează, workerul reîncearcă; mesajul nu se pierde.

### 3.3 Cont și securitate

- Signup-ul cere verificarea emailului înainte de accesul bazat pe parolă.
- După signup se afișează ecranul „verifică inboxul”; utilizatorul poate
  retrimite cu rate limit.
- După verificare și prima autentificare se enqueue-uiește o singură dată
  emailul de bun venit.
- „Am uitat parola” folosește `requestPasswordReset` din Neon Auth.
- Pagina de reset folosește `resetPassword` din Neon Auth, apoi cere o nouă
  autentificare. Politica de revocare a celorlalte sesiuni este configurată în
  Neon Auth și este verificată explicit în testarea end-to-end.
- Conturile Google nu sunt forțate să seteze parolă; UI-ul explică metoda de
  autentificare disponibilă.

### 3.4 Echipe

- Când căpitanul invită un membru existent, se enqueue-uiește
  `team-invitation` cu numele echipei și CTA spre `/cont/echipe`.
- Acceptarea/refuzul rămâne protejată de sesiune; emailul nu conține un token
  care poate modifica echipa anonim.
- Preferința `teamInvites` poate opri emailul, nu invitația in-app.

### 3.5 Înscrieri și turnee

Evenimentele tranzacționale sunt:

- înscriere trimisă — confirmare pentru căpitan/jucător;
- invitație roster pentru membrii eligibili ai echipei;
- înscriere aprobată;
- înscriere respinsă, inclusiv motivul;
- mutare pe waitlist și promovare de pe waitlist;
- deschiderea ferestrei de check-in și reminder înainte de închidere;
- confirmare check-in;
- anulare/retragere inițiată de utilizator.

Emailurile sunt deduplicate prin chei derivate din eveniment și ID-ul entității,
de exemplu `registration-approved:<registrationId>:<reviewedAt>`.

Reminderele sunt generate de un endpoint cron protejat, care caută numai
înregistrările eligibile și enqueue-uiește chei deterministe. Nu există scanări
repetate sau trimiteri duplicate.

### 3.6 Broadcasturi

Adminul folosește Resend Dashboard pentru newslettere și anunțuri. Segmentul și
Topic-ul selectează numai abonații confirmați. Fiecare broadcast include
placeholderul Resend de unsubscribe/preference center.

## 4. Livrare și retry

Un endpoint cron protejat procesează un batch limitat din outbox:

1. revendică rândurile `pending`/retry eligibile;
2. construiește template-ul din `kind` și payload;
3. trimite cu o cheie de idempotency deterministă;
4. salvează `resendEmailId` și `sentAt`;
5. la eroare temporară aplică backoff exponențial cu număr maxim de încercări;
6. la eroare permanentă marchează `failed` și păstrează un mesaj sanitizat.

Pentru UX rapid, acțiunile pot încerca un „flush” scurt după enqueue, dar
persistența în outbox este criteriul de succes. Cronul rămâne plasa de siguranță.

## 5. Webhooks și observabilitate

`POST /api/webhooks/resend` citește body-ul raw și verifică semnătura Resend
înainte de parsare/procesare. Evenimentele relevante:

- `email.sent`, `email.delivered`, `email.delivery_delayed`;
- `email.bounced`, `email.complained`, `email.suppressed`;
- `contact.updated`, pentru sincronizarea stării globale de abonare.

Webhookul actualizează outboxul și abonarea locală. Evenimentele sunt procesate
idempotent. Payloadurile sau erorile nu sunt logate integral pentru a evita
expunerea PII și a conținutului mesajelor.

Resend Dashboard rămâne suprafața principală pentru metrici și inspecția
livrărilor; aplicația păstrează doar starea necesară businessului și retry-ului.

## 6. Securitate și abuz

- Resend este importat numai în cod server-side.
- `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET` și `CRON_SECRET` nu sunt publice.
- Tokenurile newsletter sunt random, single-use, hash-uite și expiră.
- Rutele publice aplică limite pe email și IP hash-uit, fără a stoca IP brut pe
  termen lung.
- Mesajele publice nu confirmă existența unui cont.
- Template payloadurile sunt tipizate; inputul utilizatorului nu ajunge ca HTML
  arbitrar.
- Contact form: honeypot, limite de dimensiune, topic allowlist și rate limit.
- Webhookul respinge semnături invalide și timestampuri expirate.
- Business mutations și email sends sunt idempotente independent.

## 7. Variabile de mediu

```dotenv
RESEND_API_KEY=
RESEND_WEBHOOK_SECRET=
RESEND_FROM_EMAIL="onboarding@resend.dev"
RESEND_FROM_NAME="BLG Hub"
RESEND_REPLY_TO="hello@blghub.md"
RESEND_NEWSLETTER_SEGMENT_ID=
RESEND_NEWSLETTER_TOPIC_ID=
CONTACT_TO_EMAIL="hello@blghub.md"
CRON_SECRET=
```

În producție, după verificarea domeniului:

```dotenv
RESEND_FROM_EMAIL="hello@blghub.md"
```

Modul de test poate trimite numai către destinatarii permiși de Resend; testele
automate nu depind de livrare reală. În development, `CONTACT_TO_EMAIL` și
`RESEND_REPLY_TO` indică inboxul permis de contul Resend, nu adrese inexistente
de pe `blghub.md`.

## 8. Configurare externă

### Resend

- cheie API separată pentru aplicație;
- Segment `BLG Hub Newsletter`;
- Topic public `Turnee și rezultate`;
- webhook către URL-ul de producție;
- ulterior domeniul `blghub.md`, cu SPF și DKIM validate;
- pagină de unsubscribe personalizată cu identitatea BLG Hub.

### Neon Auth

- provider de email configurat către Resend;
- sender de test până la existența domeniului;
- verificare email activă pentru signup cu parolă;
- URL-uri de redirect pentru verify/reset către rutele BLG Hub;
- după domeniu, senderul `hello@blghub.md`.

Crearea resurselor externe și copierea secretelor se fac numai după confirmarea
la momentul acțiunii. Secretele nu sunt afișate în conversație sau outputurile
de verificare.

## 9. Testare

### Unit

- normalizare email și validări;
- generare/hash/expirare token double opt-in;
- maparea `kind` → subject/template;
- idempotency keys;
- retry/backoff și clasificarea erorilor;
- respectarea preferințelor;
- transformarea webhookurilor în stări locale.

### Integrare

- newsletter pending → confirmat → contact sincronizat;
- confirmare invalidă/expirată/repetată;
- contact form persistă și enqueue-uiește exact două mesaje;
- invitație/înscriere/admin review enqueue-uiesc exact evenimentul corect;
- workerul nu dublează mesajele la retry;
- webhook invalid = 400; webhook valid și repetat = idempotent;
- auth forgot/reset folosește API-ul Neon Auth fără enumerarea contului.

### Verificare manuală

- preview pentru fiecare React Email la desktop și mobil;
- formularele afișează pending/success/error reale;
- send de test către inboxul permis de Resend;
- eveniment observat în Resend Dashboard și sincronizat local;
- resetarea parolei și verificarea emailului parcurse end-to-end;
- unsubscribe dintr-un broadcast de test și actualizare locală;
- lint, test suite și build Next.js curate.

## 10. Ordine de livrare

1. fundația Resend, schema și outbox;
2. layoutul și template-urile;
3. newsletter double opt-in și contact;
4. emailurile pentru echipe și înscrieri;
5. auth verify/forgot/reset + configurarea Neon provider;
6. cron, webhookuri, preferințe și observabilitate;
7. configurarea Resend Dashboard și verificarea end-to-end;
8. domeniul se activează ulterior numai prin DNS și variabile de mediu.

## Out of scope

- inbox email în aplicație;
- editor propriu de newsletter/broadcast;
- campanii SMS/Discord;
- migrarea de la Neon Auth;
- cumpărarea domeniului sau modificarea DNS înainte ca domeniul să existe;
- analytics de marketing duplicat față de Resend Dashboard.

## Criterii de acceptare

- Newsletterul și contactul nu mai simulează succesul.
- Toate emailurile de produs sunt enqueue-uite, idempotente și retryable.
- Signup verify și password reset funcționează prin Neon Auth + Resend.
- Invitațiile și stările importante ale turneelor produc emailul corect.
- Abonarea necesită confirmare; dezabonarea este respectată și sincronizată.
- Bounce/complaint/suppression opresc marketingul ulterior pentru adresă.
- Secretele rămân server-side; webhookul și cronul sunt protejate.
- Trecerea la `hello@blghub.md` nu cere schimbări de cod.
- Testele relevante, lint și build trec; fluxurile critice sunt verificate în
  browser și în Resend Dashboard.
