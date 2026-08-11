This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Discord OAuth (legare cont)

Neon Auth beta NU expune Discord ca social provider, deci legarea Discord folosește
un flux OAuth2 propriu (independent de Neon Auth). Userul e deja autentificat prin
Neon Auth; fluxul Discord doar atașează username-ul verificat la `players.discord`.

Rute: `GET /api/discord/start` (redirect spre Discord) → `GET /api/discord/callback`
(exchange code, citește `/users/@me`, salvează username-ul). CSRF prin cookie de `state`.

Setup (o singură dată):

1. https://discord.com/developers/applications → New Application → tab **OAuth2**.
2. Copiază **Client ID** + **Client Secret**.
3. La **Redirects** adaugă exact: `<ORIGIN>/api/discord/callback`
   (local: `http://localhost:3000/api/discord/callback`; prod: domeniul tău).
   Scope folosit: `identify`.
4. Pune în `.env.local`:
   ```
   DISCORD_CLIENT_ID=...
   DISCORD_CLIENT_SECRET=...
   ```

Fără aceste env, `/api/discord/start` redirectează la `/cont?discord=neconfigurat`.

## FACEIT Connect (autentificare directă)

Legarea FACEIT folosește OAuth2 + OpenID (Authorization Code Flow **cu PKCE**),
înlocuind vechea verificare prin nickname. userinfo întoarce `guid` (= player_id),
apoi elo/level se trag din Data API. Astfel se dovedește că userul deține contul.

Rute: `GET /api/faceit/start` → `GET /api/faceit/callback`. Endpoints FACEIT:
authorize `https://accounts.faceit.com`, token `https://api.faceit.com/auth/v1/oauth/token`,
userinfo `https://api.faceit.com/auth/v1/resources/userinfo`.

Setup (o singură dată):

1. FACEIT Developer Portal → **App Studio** → app-ul tău → adaugă **OAuth2 Client**
   + **Consent Screen**.
2. Copiază **Client ID** (GUID) + **Client Secret**.
3. Redirect URI: `<ORIGIN>/api/faceit/callback` (local: `https://localhost:3000/api/faceit/callback`).
   Scopes: `openid profile email`.
4. Pune în `.env.local`:
   ```
   FACEIT_OAUTH_CLIENT_ID=...
   FACEIT_OAUTH_CLIENT_SECRET=...
   NEXT_PUBLIC_SITE_URL=https://localhost:3000
   ```

Fără aceste env, `/api/faceit/start` redirectează la `/cont?faceit=neconfigurat`.

**⚠️ FACEIT cere redirect HTTPS** (respinge `http://localhost`). Redirectul înregistrat
e `https://localhost:3000/api/faceit/callback`, deci local rulează cu HTTPS:

```
npm run dev:https   # next dev --experimental-https --port 3000
```

Prima dată acceptă avertismentul de certificat self-signed în browser. La deploy pe
un domeniu real, adaugă callback-ul `https://<domeniu>/api/faceit/callback` în același
ecran OAuth2 Client din FACEIT App Studio și setează `NEXT_PUBLIC_SITE_URL`.

## Email: Resend + React Email

Aplicația folosește Resend pentru emailurile tranzacționale și newsletter, iar
template-urile React Email se află în `emails/`. Evenimentele sunt salvate întâi în
`email_outbox`, trimise imediat în regim best-effort și reluate de cron dacă providerul
nu răspunde. Cheile de idempotency împiedică mesajele duplicate.

Fluxurile incluse:

- welcome, verificare cont și resetare parolă prin Neon Auth;
- invitații în echipă și toate schimbările de stare ale înscrierii la turneu;
- check-in deschis și reminder înainte de închidere;
- contact cu mesaj intern și confirmare către expeditor;
- newsletter cu dublu opt-in, Segment, Topic, unsubscribe și suppression sync;
- webhook semnat pentru delivered, failed, bounce, complaint și contacte.

### Configurare locală

1. Copiază variabilele Resend și `CRON_SECRET` din `.env.example` în `.env.local`.
2. Fără domeniu verificat, păstrează `RESEND_FROM_EMAIL=onboarding@resend.dev`.
   Senderul de test Resend poate trimite doar către adresa asociată contului Resend;
   destinatarii externi vor funcționa după verificarea domeniului.
3. Aplică migrarea `0018` cu `corepack pnpm db:migrate`.
4. Pornește aplicația cu `corepack pnpm dev`.
5. Pentru preview-ul template-urilor rulează separat:

   ```bash
   corepack pnpm email:dev
   ```

Nu există variabile `NEXT_PUBLIC_RESEND_*`: API key-ul și secretele rămân exclusiv pe
server. Nu copia valori secrete în README, loguri sau client bundle.

### Resurse Resend

În dashboard creează:

1. API key `BLG Hub App`;
2. Segment `BLG Hub Newsletter`;
3. Topic public opt-out `Turnee și rezultate`;
4. webhook la `https://<origin>/api/webhooks/resend` pentru evenimentele email și
   contact enumerate în planul de implementare.

Salvează ID-urile și signing secret-ul în `.env.local`/Vercel. Când `blghub.md` este
achiziționat, adaugă domeniul în Resend, publică exact în DNS înregistrările SPF/DKIM
afișate de dashboard, așteaptă statusul `Verified`, apoi schimbă senderul în
`BLG Hub <hello@blghub.md>`. Până atunci nu se creează domeniul în Resend.

### Neon Auth

În configurația Auth a aceleiași ramuri Neon selectează Resend ca email provider,
folosește cheia curentă și senderul `onboarding@resend.dev`, activează verificarea
pentru signup cu parolă și setează origin-ul aplicației pentru callback-urile de
verificare și resetare. Configurația Google OAuth rămâne neschimbată.

### Cron și operațiuni

`vercel.json` apelează `GET /api/cron/email` la fiecare 10 minute. Ruta cere exact
`Authorization: Bearer <CRON_SECRET>`. Acest program necesită un plan Vercel care
acceptă cron mai frecvent decât o dată pe zi; pe Hobby schimbă programul sau rulează
workerul dintr-un scheduler extern.

La rotirea secretelor, creează întâi noua cheie, actualizează mediile, redeployează și
abia apoi revocă cheia veche. Pentru webhook, recreează endpoint-ul sau signing secret-ul
și actualizează `RESEND_WEBHOOK_SECRET` înainte de a reactiva livrările.
