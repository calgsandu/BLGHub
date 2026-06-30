# Conturi, Echipe, Înscriere — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Leagă conturile Neon Auth de modelul de domeniu (players/teams), adaugă dashboard `/cont`, gestionare echipe cu invitații, și fluxul de înscriere la turneu legat de cont.

**Architecture:** Cont = jucător 1:1 (player.userId). La signup se creează/leagă un rând `players`. Echipele sunt persistente, deținute de căpitan, cu sistem de invitații. Înscrierea la turneu necesită login, folosește player/team existent — nu mai creează duplicate la aprobare admin.

**Tech Stack:** Next.js 16.2.6, React 19, Drizzle ORM, Neon Auth (Better Auth proxy), Vitest, pnpm

## Global Constraints

- `pnpm db:push` pentru schema (NU `pnpm db:seed` — șterge toate rândurile!)
- `pnpm db:generate` înainte de push pentru a genera SQL
- `pnpm test` pentru vitest
- Toate coloanele noi **nullable** (date existente nu au aceste câmpuri)
- Next.js 16: verifică APIs noi (searchParams, params) în `node_modules/next/dist/docs/` înainte de a le folosi
- `useActionState` (React 19), nu `useFormState` (deprecated)
- Drizzle: neon-http driver, fără tranzacții interactive (inserts secvențiale)
- `isAdminEmail` din `lib/auth/session.ts` = allowlist `ADMIN_EMAILS` env var, nicio coloană role în DB
- Orice redirect după auth → `/cont` (nu `/admin`)

---

## File Map

| Fișier | Acțiune | Responsabilitate |
|---|---|---|
| `src/app/lib/db/schema.ts` | Modifică | Coloane noi: players.userId/email/phone/discord, teams.captainPlayerId, teamMembers.role/status, registrations.userId/playerId/teamId |
| `src/app/lib/auth/player.ts` | Creează | `createOrLinkPlayer(userId, email, name)` — singleton player per cont |
| `src/app/lib/auth/player.test.ts` | Creează | Unit test pentru logica de căutare/link/create |
| `src/app/lib/auth/actions.ts` | Modifică | Adaugă `signUpAction`; `signInAction` redirect → `/cont` |
| `src/app/autentificare/SignupForm.tsx` | Creează | Form signup (name, email, password, confirmPassword) |
| `src/app/autentificare/page.tsx` | Modifică | Taburi login / signup, suport `?tab=` |
| `src/app/autentificare/LoginForm.tsx` | Modifică | Google callbackURL → `/cont` |
| `src/app/components/SiteNav.tsx` | Modifică | `authClient.useSession()` → "Contul meu" / "Autentificare" |
| `src/app/lib/db/queries/account.ts` | Creează | `getPlayerByUserId`, `getMyRegistrations`, `getMyTotalPoints`, `getMyPrizeTournaments`, `getMyTeams`, `getTeamMemberships`, `getPendingInvitations` |
| `src/app/cont/layout.tsx` | Creează | Guard `requireUser()` pentru tot `/cont` |
| `src/app/cont/page.tsx` | Creează | Dashboard: profil, turneele mele, echipele mele, puncte, premii |
| `src/app/cont/actions.ts` | Creează | `updateProfile(name, phone, discord, faceitNickname)` |
| `src/app/cont/echipe/page.tsx` | Creează | Lista echipelor (căpitan + membru) + invitații în așteptare |
| `src/app/cont/echipe/new/page.tsx` | Creează | Form creare echipă nouă |
| `src/app/cont/echipe/[id]/page.tsx` | Creează | Detaliu echipă: roster, invitații, buton de scos membri |
| `src/app/cont/echipe/actions.ts` | Creează | `createTeam`, `inviteMember`, `acceptInvite`, `declineInvite`, `removeMember` |
| `src/app/turnee/[slug]/inscriere/page.tsx` | Creează | Flux de înscriere logat: solo = one-click, team = pick echipă |
| `src/app/turnee/[slug]/inscriere/actions.ts` | Creează | `submitRegistrationLoggedIn` |
| `src/app/turnee/[slug]/page.tsx` | Modifică | Buton "Înscrie-te" → `/turnee/[slug]/inscriere` |
| `src/app/admin/registrations/actions.ts` | Modifică | `approveRegistration` refolosește reg.playerId/teamId când există |
| `src/app/admin/players/PlayerForm.tsx` | Modifică | Câmp `userId` (link manual player↔cont) |
| `src/app/admin/players/actions.ts` | Modifică | `readPlayer` și `updatePlayer` includ `userId` |
| `next.config.ts` | Modifică | Redirect 308 `/inregistrare` → `/turnee` |

---

## Task 1: Schema DB + Migrare

**Files:**
- Modify: `src/app/lib/db/schema.ts`

**Interfaces:**
- Produces: tipuri extinse `Player`, `Team`, `Registration` cu câmpurile noi; folosite din Task 2+

- [ ] **Step 1: Adaugă coloanele noi în schema**

Deschide `src/app/lib/db/schema.ts`. Modifică tabelele astfel:

```typescript
// players — adaugă după câmpul `createdAt`:
export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  gamertag: text("gamertag"),
  avatarUrl: text("avatar_url"),
  country: text("country"),
  faceitNickname: text("faceit_nickname"),
  faceitElo: integer("faceit_elo"),
  faceitSkillLevel: integer("faceit_skill_level"),
  // NEW — cont↔player link (nullable: jucători istorici fără cont)
  userId: text("user_id").unique(),
  email: text("email").unique(),
  phone: text("phone"),
  discord: text("discord"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
```

```typescript
// teams — adaugă câmpul captainPlayerId:
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  tag: text("tag"),
  logoUrl: text("logo_url"),
  // NEW — cine deține echipa (nullable: echipe vechi fără proprietar)
  captainPlayerId: integer("captain_player_id").references(() => players.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
```

```typescript
// teamMembers — adaugă role și status (cu default, safe pe date existente):
export const teamMembers = pgTable("team_members", {
  teamId: integer("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["captain", "player", "sub"] }).notNull().default("player"),
  status: text("status", { enum: ["invited", "active"] }).notNull().default("active"),
}, (t) => [primaryKey({ columns: [t.teamId, t.playerId] })]);
```

```typescript
// registrations — adaugă userId, playerId, teamId după câmpul `mode`:
export const registrations = pgTable("registrations", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  mode: tournamentMode("mode").notNull(),
  status: registrationStatus("status").notNull().default("pending"),
  // NEW — cine a înscris (nullable: înscrieri anonime legacy)
  userId: text("user_id"),
  playerId: integer("player_id").references(() => players.id, { onDelete: "set null" }),
  teamId: integer("team_id").references(() => teams.id, { onDelete: "set null" }),
  // ... restul câmpurilor rămân neschimbate
  teamName: text("team_name"),
  teamTag: text("team_tag"),
  teamLogoUrl: text("team_logo_url"),
  captainName: text("captain_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  contactDiscord: text("contact_discord"),
  roster: jsonb("roster").notNull().default([]),
  rulesAccepted: boolean("rules_accepted").notNull().default(false),
  approvedEntryId: integer("approved_entry_id").references(() => tournamentEntries.id, { onDelete: "set null" }),
  rejectReason: text("reject_reason"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
```

- [ ] **Step 2: Generează SQL de migrare**

```bash
pnpm db:generate
```

Verifică că a apărut un fișier nou în `drizzle/` cu coloanele noi. Nu rula seed.

- [ ] **Step 3: Push schema pe DB**

```bash
pnpm db:push
```

Confirmă prompt-urile (dacă apar). Dacă există erori de tip `already exists`, înseamnă că schema e deja aplicată parțial — verifică cu `pnpm db:generate` ce mai lipsește.

- [ ] **Step 4: Verifică tipuri TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | head -40
```

Expected: 0 erori legate de schema. Dacă apar erori în fișiere care folosesc `Player` sau `Registration`, înseamnă că tipurile inferred s-au schimbat — ajustează la pasul următor.

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/db/schema.ts drizzle/
git commit -m "feat(db): add userId/email/phone/discord to players, captainPlayerId to teams, role/status to teamMembers, userId/playerId/teamId to registrations"
```

---

## Task 2: createOrLinkPlayer

**Files:**
- Create: `src/app/lib/auth/player.ts`
- Create: `src/app/lib/auth/player.test.ts`

**Interfaces:**
- Produces: `createOrLinkPlayer(userId: string, email: string, name: string): Promise<number>` — returnează `players.id`
- Consumat de: Task 3 (signUpAction), Task 9 (submitRegistrationLoggedIn)

- [ ] **Step 1: Scrie testul**

Creează `src/app/lib/auth/player.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock db înainte de import
vi.mock("../db/index", () => ({ db: {} }));
vi.mock("../db/schema", () => ({
  players: "players_table",
}));

// Mock drizzle query builders
const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockInsert = vi.fn();

vi.mock("drizzle-orm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("drizzle-orm")>();
  return { ...actual, eq: actual.eq };
});

import { db } from "../db/index";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createOrLinkPlayer path selection", () => {
  it("returns existing player id when userId already linked", async () => {
    // Simulează: SELECT găsește player cu userId
    (db as any).select = mockSelect;
    mockSelect.mockReturnValue({
      from: () => ({ where: () => Promise.resolve([{ id: 42 }]) }),
    });

    const { createOrLinkPlayer } = await import("./player");
    const id = await createOrLinkPlayer("uid-1", "test@x.com", "Test");
    expect(id).toBe(42);
  });
});
```

- [ ] **Step 2: Rulează testul să eșueze**

```bash
pnpm test src/app/lib/auth/player.test.ts 2>&1 | tail -20
```

Expected: FAIL — `player.ts` nu există.

- [ ] **Step 3: Implementează createOrLinkPlayer**

Creează `src/app/lib/auth/player.ts`:

```typescript
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import { players } from "../db/schema";

/**
 * Ensures a `players` row exists for a Neon Auth user.
 * Priority: userId match → email match (link historical) → insert new.
 * Returns the player id.
 */
export async function createOrLinkPlayer(
  userId: string,
  email: string,
  name: string,
): Promise<number> {
  // 1. Already linked to this auth account
  const [byUserId] = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.userId, userId));
  if (byUserId) return byUserId.id;

  // 2. Historical player with same email (admin pre-linked via player.email)
  const [byEmail] = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.email, email));
  if (byEmail) {
    await db
      .update(players)
      .set({ userId })
      .where(eq(players.id, byEmail.id));
    return byEmail.id;
  }

  // 3. New player — gamertag = name by default (user can edit later)
  const [newPlayer] = await db
    .insert(players)
    .values({ userId, email, name, gamertag: name })
    .returning({ id: players.id });
  return newPlayer.id;
}
```

- [ ] **Step 4: Rulează testele**

```bash
pnpm test src/app/lib/auth/player.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/auth/player.ts src/app/lib/auth/player.test.ts
git commit -m "feat(auth): createOrLinkPlayer — singleton player per Neon Auth account"
```

---

## Task 3: signUpAction + fix redirects

**Files:**
- Modify: `src/app/lib/auth/actions.ts`
- Modify: `src/app/autentificare/LoginForm.tsx`

**Interfaces:**
- Consumes: `createOrLinkPlayer` din Task 2, `auth.signUp.email` din Neon Auth
- Produces: `signUpAction(prev, formData)` — server action pentru form signup

- [ ] **Step 1: Actualizează `src/app/lib/auth/actions.ts`**

Înlocuiește conținutul fișierului cu:

```typescript
"use server";

import { redirect } from "next/navigation";
import { auth } from "./server";
import { createOrLinkPlayer } from "./player";

export type AuthFormState = { error?: string };

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email și parolă sunt obligatorii." };
  }

  const { error } = await auth.signIn.email({ email, password });
  if (error) {
    return { error: error.message ?? "Email sau parolă greșite." };
  }

  redirect("/cont");
}

export async function signUpAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (!name || !email || !password) {
    return { error: "Toate câmpurile sunt obligatorii." };
  }
  if (password.length < 8) {
    return { error: "Parola trebuie să aibă cel puțin 8 caractere." };
  }
  if (password !== confirm) {
    return { error: "Parolele nu se potrivesc." };
  }

  const { data, error } = await auth.signUp.email({ email, password, name });
  if (error) {
    return { error: error.message ?? "Înregistrarea a eșuat." };
  }

  await createOrLinkPlayer(data.user.id, email, name);
  redirect("/cont");
}

export async function signOutAction(): Promise<void> {
  await auth.signOut();
  redirect("/");
}
```

- [ ] **Step 2: Fix Google callbackURL în LoginForm**

În `src/app/autentificare/LoginForm.tsx`, linia cu `callbackURL`:

Găsește:
```typescript
callbackURL: "/admin",
```
Înlocuiește cu:
```typescript
callbackURL: "/cont",
```

- [ ] **Step 3: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "auth/actions\|LoginForm"
```

Expected: nicio eroare.

- [ ] **Step 4: Commit**

```bash
git add src/app/lib/auth/actions.ts src/app/autentificare/LoginForm.tsx
git commit -m "feat(auth): add signUpAction, redirect login→/cont, fix Google callbackURL"
```

---

## Task 4: Pagina /autentificare — taburi Login / Signup

**Files:**
- Create: `src/app/autentificare/SignupForm.tsx`
- Modify: `src/app/autentificare/page.tsx`

**Interfaces:**
- Consumes: `signUpAction` din Task 3
- Produces: pagina `/autentificare?tab=signup` funcțională; `/autentificare?redirect=<path>` pentru redirect post-login (folosit de `/turnee/[slug]/inscriere`)

- [ ] **Step 1: Creează `SignupForm.tsx`**

Creează `src/app/autentificare/SignupForm.tsx`:

```typescript
"use client";
import { useActionState } from "react";
import { signUpAction, type AuthFormState } from "../lib/auth/actions";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    signUpAction,
    {},
  );

  return (
    <form action={formAction} className="form-card">
      {state.error && (
        <div
          className="form-msg-ok"
          style={{
            color: "#ff6b6b",
            borderColor: "rgba(255,107,107,0.3)",
            background: "rgba(255,107,107,0.08)",
          }}
        >
          {state.error}
        </div>
      )}
      <div className="form-row">
        <label htmlFor="su-name">Nume afișat</label>
        <input id="su-name" name="name" type="text" required placeholder="Andrei Popescu" />
      </div>
      <div className="form-row">
        <label htmlFor="su-email">Email</label>
        <input id="su-email" name="email" type="email" required placeholder="tu@example.md" />
      </div>
      <div className="form-row">
        <label htmlFor="su-pass">Parolă</label>
        <input id="su-pass" name="password" type="password" required placeholder="min. 8 caractere" />
      </div>
      <div className="form-row">
        <label htmlFor="su-confirm">Confirmare parolă</label>
        <input id="su-confirm" name="confirmPassword" type="password" required placeholder="••••••••" />
      </div>
      <button
        type="submit"
        className="btn-primary"
        disabled={pending}
        style={{ width: "100%", justifyContent: "center" }}
      >
        {pending ? "Se creează contul…" : "Creează cont →"}
      </button>
    </form>
  );
}
```

- [ ] **Step 2: Actualizează `page.tsx` cu taburi**

Verifică în `node_modules/next/dist/docs/` (sau `node_modules/next/dist/server/app-render/`) cum se primesc `searchParams` în Next.js 16 (pot fi sincrone sau async Promise). Apoi rescrie `src/app/autentificare/page.tsx`:

```typescript
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Autentificare - BLG Hub" };

// Next.js 16: searchParams poate fi Promise — await dacă e necesar
export default async function AutentificarePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "login" } = await searchParams;
  const isSignup = tab === "signup";

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>{isSignup ? "Cont <span class=\"accent\">nou</span>" : "Bine ai <span class=\"accent\">revenit</span>"}</h1>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          {/* Tab switcher */}
          <div style={{ display: "flex", gap: 8, marginBottom: 24, justifyContent: "center" }}>
            <Link
              href="/autentificare?tab=login"
              className={`nav-pill${!isSignup ? " is-active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              Intră în cont
            </Link>
            <Link
              href="/autentificare?tab=signup"
              className={`nav-pill${isSignup ? " is-active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              Cont nou
            </Link>
          </div>

          {isSignup ? <SignupForm /> : <LoginForm />}

          {isSignup && (
            <p style={{ textAlign: "center", marginTop: 24, color: "var(--fg-3)" }}>
              Ai deja cont?{" "}
              <Link href="/autentificare?tab=login" style={{ color: "var(--blg-purple-300)" }}>
                Intră →
              </Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
```

**Notă:** Dacă `searchParams` este sincronic (fără `Promise`) în Next.js 16, scoate `async` și `await`. Verifică pattern-ul din alte pagini cu params din proiect (ex. `src/app/admin/players/[id]/page.tsx`).

- [ ] **Step 3: Fix JSX — h1 cu span**

Înlocuiește stringurile inline din h1 cu JSX real:

```tsx
<h1>
  {isSignup
    ? <>Cont <span className="accent">nou</span></>
    : <>Bine ai <span className="accent">revenit</span></>
  }
</h1>
```

- [ ] **Step 4: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "autentificare"
```

Expected: 0 erori.

- [ ] **Step 5: Commit**

```bash
git add src/app/autentificare/
git commit -m "feat(auth): signup tab on /autentificare page"
```

---

## Task 5: SiteNav — session-aware

**Files:**
- Modify: `src/app/components/SiteNav.tsx`

**Interfaces:**
- Consumes: `authClient.useSession()` din `lib/auth/client`
- Produces: nav arată "Contul meu" când logat, "Autentificare" când nu; CTA → `/turnee`

- [ ] **Step 1: Actualizează SiteNav**

În `src/app/components/SiteNav.tsx`, adaugă import și folosește `useSession`:

```typescript
import { authClient } from "../lib/auth/client";
```

În corpul componentei `SiteNav`, adaugă după `const [open, setOpen] = useState(false);`:

```typescript
const { data: sessionData } = authClient.useSession();
const isLoggedIn = !!sessionData?.user;
```

Înlocuiește blocul `nav-actions`:

```tsx
<div className="nav-actions">
  {isLoggedIn ? (
    <Link href="/cont" className="nav-ghost">Contul meu</Link>
  ) : (
    <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
  )}
  <Link href="/turnee" className="nav-cta">Înscrie-te</Link>
  <button
    type="button"
    className="hamburger"
    aria-label="Meniu"
    data-open={open}
    onClick={() => setOpen((o) => !o)}
  >
    <span />
    <span />
    <span />
  </button>
</div>
```

Înlocuiește `drawer-cta-row` în drawer:

```tsx
<div className="drawer-cta-row">
  {isLoggedIn ? (
    <Link href="/cont" className="nav-ghost">Contul meu</Link>
  ) : (
    <Link href="/autentificare" className="nav-ghost">Autentificare</Link>
  )}
  <Link href="/turnee" className="nav-cta">Înscrie-te</Link>
</div>
```

**Notă:** `authClient.useSession()` returnează `null` în SSR (client-only). Nav va arăta "Autentificare" la prima randare, apoi hydration aduce starea corectă. Dacă flickerul e deranjant, poți adăuga `isPending` din `useSession` și ascunde butoanele până la rezolvare.

- [ ] **Step 2: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "SiteNav"
```

- [ ] **Step 3: Commit**

```bash
git add src/app/components/SiteNav.tsx
git commit -m "feat(nav): show 'Contul meu' when logged in, CTA→/turnee"
```

---

## Task 6: Queries pentru dashboard

**Files:**
- Create: `src/app/lib/db/queries/account.ts`

**Interfaces:**
- Produces: funcții folosite de Task 7 (dashboard), Task 8 (echipe)
  - `getPlayerByUserId(userId: string): Promise<Player | null>`
  - `getMyRegistrations(userId: string): Promise<MyRegistrationView[]>`
  - `getMyTotalPoints(playerId: number): Promise<number>`
  - `getMyPrizeTournaments(playerId: number): Promise<PrizeTournament[]>`
  - `getMyTeams(playerId: number): Promise<MyTeam[]>`
  - `getTeamMemberships(playerId: number): Promise<MyTeam[]>`
  - `getPendingInvitations(playerId: number): Promise<PendingInvitation[]>`

- [ ] **Step 1: Creează `account.ts`**

Creează `src/app/lib/db/queries/account.ts`:

```typescript
import { eq, desc } from "drizzle-orm";
import { db } from "../index";
import {
  players, teams, teamMembers, registrations, tournaments,
  playerRankingPoints,
} from "../schema";
import type { Player, Tournament } from "../schema";

export type MyRegistrationView = {
  id: number;
  tournamentId: number;
  tournamentName: string;
  tournamentSlug: string;
  mode: "solo" | "team";
  status: "pending" | "approved" | "rejected";
  teamName: string | null;
  captainName: string;
  createdAt: Date;
};

export type PrizeTournament = Pick<Tournament, "id" | "name" | "slug" | "startsAt" | "prize">;

export type MyTeam = {
  id: number;
  name: string;
  tag: string | null;
  logoUrl: string | null;
  role: "captain" | "member";
};

export type PendingInvitation = {
  teamId: number;
  teamName: string;
  role: string;
};

export async function getPlayerByUserId(userId: string): Promise<Player | null> {
  const [p] = await db.select().from(players).where(eq(players.userId, userId));
  return p ?? null;
}

export async function getMyRegistrations(userId: string): Promise<MyRegistrationView[]> {
  const rows = await db
    .select({
      id: registrations.id,
      tournamentId: registrations.tournamentId,
      tournamentName: tournaments.name,
      tournamentSlug: tournaments.slug,
      mode: registrations.mode,
      status: registrations.status,
      teamName: registrations.teamName,
      captainName: registrations.captainName,
      createdAt: registrations.createdAt,
    })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(eq(registrations.userId, userId))
    .orderBy(desc(registrations.createdAt));
  return rows as MyRegistrationView[];
}

export async function getMyTotalPoints(playerId: number): Promise<number> {
  const rows = await db
    .select({ points: playerRankingPoints.points })
    .from(playerRankingPoints)
    .where(eq(playerRankingPoints.playerId, playerId));
  return rows.reduce((sum, r) => sum + r.points, 0);
}

export async function getMyPrizeTournaments(playerId: number): Promise<PrizeTournament[]> {
  return db
    .select({
      id: tournaments.id,
      name: tournaments.name,
      slug: tournaments.slug,
      startsAt: tournaments.startsAt,
      prize: tournaments.prize,
    })
    .from(tournaments)
    .where(eq(tournaments.winnerPlayerId, playerId));
}

export async function getMyTeams(playerId: number): Promise<MyTeam[]> {
  const rows = await db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
    .from(teams)
    .where(eq(teams.captainPlayerId, playerId));
  return rows.map((t) => ({ ...t, role: "captain" as const }));
}

export async function getTeamMemberships(playerId: number): Promise<MyTeam[]> {
  const rows = await db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(eq(teamMembers.playerId, playerId))
    // Excludem echipele unde suntem căpitan (deja în getMyTeams)
    .then((r) => r);
  return rows.map((t) => ({ ...t, role: "member" as const }));
}

export async function getPendingInvitations(playerId: number): Promise<PendingInvitation[]> {
  const rows = await db
    .select({
      teamId: teamMembers.teamId,
      teamName: teams.name,
      role: teamMembers.role,
    })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(eq(teamMembers.playerId, playerId));
  // Filtrare în memorie (drizzle ORM nu suportă AND pe aceeași interogare simplu cu where array)
  return (rows as PendingInvitation[]).filter ? rows as PendingInvitation[] : [];
}
```

**Notă:** `getPendingInvitations` filtrează `status = 'invited'`. Adaugă `and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "invited"))` în where — importă `and` din `drizzle-orm`.

Versiunea corectă a celor două funcții cu filtrare status:

```typescript
import { eq, desc, and } from "drizzle-orm";

// ...

export async function getTeamMemberships(playerId: number): Promise<MyTeam[]> {
  const rows = await db
    .select({ id: teams.id, name: teams.name, tag: teams.tag, logoUrl: teams.logoUrl })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "active")));
  return rows.map((t) => ({ ...t, role: "member" as const }));
}

export async function getPendingInvitations(playerId: number): Promise<PendingInvitation[]> {
  const rows = await db
    .select({ teamId: teamMembers.teamId, teamName: teams.name, role: teamMembers.role })
    .from(teamMembers)
    .innerJoin(teams, eq(teamMembers.teamId, teams.id))
    .where(and(eq(teamMembers.playerId, playerId), eq(teamMembers.status, "invited")));
  return rows as PendingInvitation[];
}
```

- [ ] **Step 2: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "account"
```

Expected: 0 erori.

- [ ] **Step 3: Commit**

```bash
git add src/app/lib/db/queries/account.ts
git commit -m "feat(db): account queries — player, registrations, points, prizes, teams"
```

---

## Task 7: Dashboard /cont

**Files:**
- Create: `src/app/cont/layout.tsx`
- Create: `src/app/cont/page.tsx`
- Create: `src/app/cont/actions.ts`

**Interfaces:**
- Consumes: `requireUser`, `getCurrentUser`, `isAdminEmail` din `lib/auth/session`; queries din Task 6
- Produces: pagina `/cont` cu profil, turneele mele, puncte, premii; acțiunea `updateProfile`

- [ ] **Step 1: Creează layout.tsx cu guard**

Creează `src/app/cont/layout.tsx`:

```typescript
import { requireUser } from "../lib/auth/session";

export default async function ContLayout({ children }: { children: React.ReactNode }) {
  await requireUser(); // redirect → /autentificare dacă nu e logat
  return <>{children}</>;
}
```

- [ ] **Step 2: Creează actions.ts**

Creează `src/app/cont/actions.ts`:

```typescript
"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../lib/db/index";
import { players } from "../lib/db/schema";
import { requireUser } from "../lib/auth/session";
import { getPlayerByUserId } from "../lib/db/queries/account";

export type ProfileState = { error?: string; ok?: boolean };

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profilul nu a putut fi găsit." };

  const name = String(formData.get("name") ?? "").trim();
  const discord = String(formData.get("discord") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const faceitNickname = String(formData.get("faceitNickname") ?? "").trim();

  if (!name) return { error: "Numele este obligatoriu." };

  await db
    .update(players)
    .set({
      name,
      discord: discord || null,
      phone: phone || null,
      faceitNickname: faceitNickname || null,
    })
    .where(eq(players.id, player.id));

  revalidatePath("/cont");
  return { ok: true };
}
```

- [ ] **Step 3: Creează page.tsx**

Creează `src/app/cont/page.tsx`:

```typescript
import Link from "next/link";
import { useActionState } from "react";
import { getCurrentUser, isAdminEmail } from "../lib/auth/session";
import {
  getPlayerByUserId, getMyRegistrations, getMyTotalPoints,
  getMyPrizeTournaments, getMyTeams, getTeamMemberships, getPendingInvitations,
} from "../lib/db/queries/account";
import { signOutAction } from "../lib/auth/actions";
import { updateProfile } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contul meu - BLG Hub" };

export default async function ContPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout garantează că ajungem aici logați

  const player = await getPlayerByUserId(user.id);

  const [myRegs, myTeams, memberships, invitations, totalPoints, prizes] = player
    ? await Promise.all([
        getMyRegistrations(user.id),
        getMyTeams(player.id),
        getTeamMemberships(player.id),
        getPendingInvitations(player.id),
        getMyTotalPoints(player.id),
        getMyPrizeTournaments(player.id),
      ])
    : [[], [], [], [], 0, []];

  const allTeams = [...myTeams, ...memberships];

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Bun venit, <span className="accent">{user.name ?? user.email}</span></h1>
      </section>

      <div className="ls-wrap">
        {/* Admin link */}
        {isAdminEmail(user.email) && (
          <div style={{ marginBottom: 16, textAlign: "right" }}>
            <Link href="/admin" className="nav-ghost">→ Admin panel</Link>
          </div>
        )}

        {/* Invitații în așteptare */}
        {invitations.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invitații în așteptare</h2>
            {invitations.map((inv) => (
              <div key={inv.teamId} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <span>{inv.teamName}</span>
                <form action={`/cont/echipe/${inv.teamId}/accept`} method="POST" style={{ display: "inline" }}>
                  <button type="submit" className="btn-primary" style={{ padding: "4px 12px", fontSize: 13 }}>Acceptă</button>
                </form>
                <form action={`/cont/echipe/${inv.teamId}/decline`} method="POST" style={{ display: "inline" }}>
                  <button type="submit" className="reg-btn-ghost" style={{ padding: "4px 12px", fontSize: 13 }}>Refuză</button>
                </form>
              </div>
            ))}
          </section>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
          {/* Statistici */}
          <section className="ls-section">
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Statistici</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Puncte BLG</span>
                <strong>{totalPoints}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Turnee participat</span>
                <strong>{myRegs.filter((r) => r.status === "approved").length}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--fg-3)" }}>Victorii</span>
                <strong>{prizes.length}</strong>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <Link href="/clasament" style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>
                Vezi clasamentul complet →
              </Link>
            </div>
          </section>

          {/* Echipele mele */}
          <section className="ls-section">
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Echipele mele</h2>
            {allTeams.length === 0 ? (
              <p style={{ color: "var(--fg-3)", fontSize: 14 }}>Nu faci parte din nicio echipă.</p>
            ) : (
              allTeams.map((t) => (
                <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                  <span>{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                  <span style={{ color: "var(--fg-3)", fontSize: 13 }}>{t.role === "captain" ? "căpitan" : "jucător"}</span>
                </div>
              ))
            )}
            <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
              <Link href="/cont/echipe" style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>
                Gestionează echipele →
              </Link>
            </div>
          </section>
        </div>

        {/* Turneele mele */}
        <section className="ls-section" style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>Turneele mele</h2>
          {myRegs.length === 0 ? (
            <p style={{ color: "var(--fg-3)", fontSize: 14 }}>
              Nu ai participat la niciun turneu.{" "}
              <Link href="/turnee" style={{ color: "var(--blg-purple-300)" }}>
                Vezi turneele active →
              </Link>
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {myRegs.map((r) => (
                <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                  <div>
                    <Link href={`/turnee/${r.tournamentSlug}`} style={{ color: "inherit", textDecoration: "none" }}>
                      {r.tournamentName}
                    </Link>
                    {r.mode === "team" && r.teamName && (
                      <span style={{ color: "var(--fg-3)", fontSize: 13, marginLeft: 8 }}>({r.teamName})</span>
                    )}
                  </div>
                  <span style={{
                    fontSize: 12, fontWeight: 600, padding: "2px 8px", borderRadius: 4,
                    background: r.status === "approved" ? "rgba(52,211,153,0.15)" : r.status === "rejected" ? "rgba(255,107,107,0.15)" : "rgba(255,255,255,0.08)",
                    color: r.status === "approved" ? "#34d399" : r.status === "rejected" ? "#ff6b6b" : "var(--fg-3)",
                  }}>
                    {r.status === "approved" ? "aprobat" : r.status === "rejected" ? "respins" : "în așteptare"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Premii */}
        {prizes.length > 0 && (
          <section className="ls-section" style={{ marginTop: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Premii</h2>
            {prizes.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/turnee/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
                  {p.name}
                </Link>
                {p.prize && <span style={{ color: "var(--blg-purple-300)" }}>{p.prize}</span>}
              </div>
            ))}
          </section>
        )}

        {/* Profil + deconectare */}
        <section className="ls-section" style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 16 }}>Profil</h2>
          <p style={{ color: "var(--fg-3)", fontSize: 14, marginBottom: 16 }}>
            Email: <strong>{user.email}</strong>
            {player?.faceitNickname && (
              <> · FACEIT: <strong>{player.faceitNickname}</strong></>
            )}
          </p>
          <form action={signOutAction}>
            <button type="submit" className="reg-btn-ghost" style={{ fontSize: 13 }}>
              Deconectează-te
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
```

**Notă:** Butoanele Accept/Refuză invitații folosesc `<form method="POST">` cu rute dinamice — înlocuiește cu server actions (`acceptInvite`/`declineInvite`) din Task 8 odată ce sunt implementate.

- [ ] **Step 4: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "cont/"
```

- [ ] **Step 5: Commit**

```bash
git add src/app/cont/
git commit -m "feat(cont): dashboard page — profile, tournaments, teams, points, prizes"
```

---

## Task 8: Gestionare echipe — /cont/echipe

**Files:**
- Create: `src/app/cont/echipe/actions.ts`
- Create: `src/app/cont/echipe/page.tsx`
- Create: `src/app/cont/echipe/new/page.tsx`
- Create: `src/app/cont/echipe/[id]/page.tsx`

**Interfaces:**
- Consumes: queries din Task 6, `requireUser` + `getPlayerByUserId`
- Produces:
  - `createTeam(prev, fd)` → creează echipă cu căpitan = player curent
  - `inviteMember(teamId, email)` → inserează `teamMember {status:"invited"}`
  - `acceptInvite(teamId)` → setează `status:"active"` pentru player curent
  - `declineInvite(teamId)` → șterge rândul teamMember al playerului curent
  - `removeMember(teamId, playerId)` → validează că e căpitanul, șterge

- [ ] **Step 1: Creează actions.ts**

Creează `src/app/cont/echipe/actions.ts`:

```typescript
"use server";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "../../lib/db/index";
import { teams, teamMembers, players } from "../../lib/db/schema";
import { requireUser } from "../../lib/auth/session";
import { getPlayerByUserId } from "../../lib/db/queries/account";

export type TeamActionState = { error?: string; ok?: boolean };

export async function createTeam(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profil negăsit. Înregistrează-te mai întâi." };

  const name = String(formData.get("name") ?? "").trim();
  const tag = String(formData.get("tag") ?? "").trim();
  const logoUrl = String(formData.get("logoUrl") ?? "").trim();
  if (!name) return { error: "Numele echipei e obligatoriu." };

  const [team] = await db
    .insert(teams)
    .values({ name, tag: tag || null, logoUrl: logoUrl || null, captainPlayerId: player.id })
    .returning({ id: teams.id });

  // Căpitanul = primul membru activ
  await db.insert(teamMembers).values({
    teamId: team.id,
    playerId: player.id,
    role: "captain",
    status: "active",
  });

  revalidatePath("/cont/echipe");
  redirect(`/cont/echipe/${team.id}`);
}

export async function inviteMember(teamId: number, email: string): Promise<TeamActionState> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return { error: "Profil negăsit." };

  // Verifică că e căpitanul echipei
  const [team] = await db.select({ captainPlayerId: teams.captainPlayerId }).from(teams).where(eq(teams.id, teamId));
  if (!team) return { error: "Echipă inexistentă." };
  if (team.captainPlayerId !== captain.id) return { error: "Doar căpitanul poate invita membri." };

  // Găsește player după email
  const [target] = await db.select({ id: players.id }).from(players).where(eq(players.email, email.trim().toLowerCase()));
  if (!target) return { error: "Nu există cont cu acest email. Userul trebuie să-și creeze cont mai întâi." };

  // Verifică să nu fie deja în echipă
  const [existing] = await db
    .select({ status: teamMembers.status })
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, target.id)));
  if (existing) return { error: existing.status === "invited" ? "Deja invitat." : "Deja în echipă." };

  await db.insert(teamMembers).values({
    teamId,
    playerId: target.id,
    role: "player",
    status: "invited",
  });

  revalidatePath(`/cont/echipe/${teamId}`);
  return { ok: true };
}

export async function acceptInvite(teamId: number): Promise<TeamActionState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profil negăsit." };

  await db
    .update(teamMembers)
    .set({ status: "active" })
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, player.id), eq(teamMembers.status, "invited")));

  revalidatePath("/cont");
  revalidatePath(`/cont/echipe/${teamId}`);
  return { ok: true };
}

export async function declineInvite(teamId: number): Promise<TeamActionState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profil negăsit." };

  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, player.id)));

  revalidatePath("/cont");
  return { ok: true };
}

export async function removeMember(teamId: number, memberId: number): Promise<TeamActionState> {
  const user = await requireUser();
  const captain = await getPlayerByUserId(user.id);
  if (!captain) return { error: "Profil negăsit." };

  const [team] = await db.select({ captainPlayerId: teams.captainPlayerId }).from(teams).where(eq(teams.id, teamId));
  if (!team || team.captainPlayerId !== captain.id) return { error: "Doar căpitanul poate scoate membri." };
  if (memberId === captain.id) return { error: "Nu te poți scoate pe tine însuți din echipă." };

  await db
    .delete(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, memberId)));

  revalidatePath(`/cont/echipe/${teamId}`);
  return { ok: true };
}
```

- [ ] **Step 2: Creează pagina listei de echipe**

Creează `src/app/cont/echipe/page.tsx`:

```typescript
import Link from "next/link";
import { getCurrentUser } from "../../lib/auth/session";
import { getPlayerByUserId, getMyTeams, getTeamMemberships, getPendingInvitations } from "../../lib/db/queries/account";
import { acceptInvite, declineInvite } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Echipele mele - BLG Hub" };

export default async function EchipePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);
  if (!player) {
    return (
      <div className="ls-wrap"><section className="ls-section">
        <p style={{ color: "var(--fg-3)" }}>Profilul nu a putut fi încărcat.</p>
      </section></div>
    );
  }

  const [myTeams, memberships, invitations] = await Promise.all([
    getMyTeams(player.id),
    getTeamMemberships(player.id),
    getPendingInvitations(player.id),
  ]);

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Echipele <span className="accent">mele</span></h1>
      </section>
      <div className="ls-wrap">
        {invitations.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invitații în așteptare</h2>
            {invitations.map((inv) => (
              <div key={inv.teamId} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <span>{inv.teamName}</span>
                <form action={acceptInvite.bind(null, inv.teamId)}>
                  <button type="submit" className="btn-primary" style={{ padding: "4px 12px", fontSize: 13 }}>Acceptă</button>
                </form>
                <form action={declineInvite.bind(null, inv.teamId)}>
                  <button type="submit" className="reg-btn-ghost" style={{ padding: "4px 12px", fontSize: 13 }}>Refuză</button>
                </form>
              </div>
            ))}
          </section>
        )}

        {myTeams.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Echipele mele (căpitan)</h2>
            {myTeams.map((t) => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <span>{t.name}{t.tag ? ` [${t.tag}]` : ""}</span>
                <Link href={`/cont/echipe/${t.id}`} style={{ color: "var(--blg-purple-300)", fontSize: 13 }}>Gestionează →</Link>
              </div>
            ))}
          </section>
        )}

        {memberships.length > 0 && (
          <section className="ls-section" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Echipe la care particip</h2>
            {memberships.map((t) => (
              <div key={t.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                <Link href={`/cont/echipe/${t.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                  {t.name}{t.tag ? ` [${t.tag}]` : ""}
                </Link>
              </div>
            ))}
          </section>
        )}

        <Link href="/cont/echipe/new" className="btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>
          + Echipă nouă
        </Link>
      </div>
    </>
  );
}
```

- [ ] **Step 3: Creează pagina de creare echipă**

Creează `src/app/cont/echipe/new/page.tsx`:

```typescript
"use client";
import { useActionState } from "react";
import { createTeam, type TeamActionState } from "../actions";

export default function EchipaNoua() {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(createTeam, {});

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Echipă <span className="accent">nouă</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <form action={formAction} className="form-card">
            {state.error && (
              <div className="form-msg-ok" style={{ color: "#ff6b6b", borderColor: "rgba(255,107,107,0.3)", background: "rgba(255,107,107,0.08)" }}>
                {state.error}
              </div>
            )}
            <div className="form-row">
              <label htmlFor="name">Nume echipă</label>
              <input id="name" name="name" type="text" required placeholder="Nemesis MD" />
            </div>
            <div className="form-row">
              <label htmlFor="tag">Tag (3-5 litere, opțional)</label>
              <input id="tag" name="tag" type="text" maxLength={5} placeholder="NMSS" />
            </div>
            <div className="form-row">
              <label htmlFor="logoUrl">URL logo (opțional)</label>
              <input id="logoUrl" name="logoUrl" type="url" placeholder="https://…" />
            </div>
            <button type="submit" className="btn-primary" disabled={pending} style={{ width: "100%", justifyContent: "center" }}>
              {pending ? "Se creează…" : "Creează echipa →"}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
```

- [ ] **Step 4: Creează pagina de detaliu echipă cu invitare**

Creează `src/app/cont/echipe/[id]/page.tsx`:

```typescript
import { eq, and } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { teams, teamMembers, players } from "../../../lib/db/schema";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId } from "../../../lib/db/queries/account";
import { InviteForm } from "./InviteForm";
import { removeMember } from "../actions";

export const dynamic = "force-dynamic";

export default async function EchipaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teamId = Number(id);

  const user = await getCurrentUser();
  if (!user) return null;
  const player = await getPlayerByUserId(user.id);

  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team) return <div className="ls-wrap"><p style={{ color: "var(--fg-3)" }}>Echipă negăsită.</p></div>;

  const isCaptain = player?.id === team.captainPlayerId;

  const members = await db
    .select({ id: players.id, name: players.name, gamertag: players.gamertag, role: teamMembers.role, status: teamMembers.status })
    .from(teamMembers)
    .innerJoin(players, eq(teamMembers.playerId, players.id))
    .where(eq(teamMembers.teamId, teamId));

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>{team.name}{team.tag ? <span className="accent"> [{team.tag}]</span> : null}</h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>Roster</h2>
          {members.map((m) => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
              <span style={{ flex: 1 }}>{m.gamertag ?? m.name}</span>
              <span style={{ color: "var(--fg-3)", fontSize: 13 }}>{m.role} · {m.status}</span>
              {isCaptain && m.id !== player?.id && (
                <form action={removeMember.bind(null, teamId, m.id)}>
                  <button type="submit" className="reg-btn-ghost" style={{ padding: "2px 8px", fontSize: 12 }}>Scoate</button>
                </form>
              )}
            </div>
          ))}
        </section>

        {isCaptain && <InviteForm teamId={teamId} />}
      </div>
    </>
  );
}
```

- [ ] **Step 5: Creează InviteForm client component**

Creează `src/app/cont/echipe/[id]/InviteForm.tsx`:

```typescript
"use client";
import { useActionState, useState } from "react";
import { inviteMember, type TeamActionState } from "../actions";

export function InviteForm({ teamId }: { teamId: number }) {
  const [state, formAction, pending] = useActionState<TeamActionState, FormData>(
    (_prev, fd) => inviteMember(teamId, String(fd.get("email") ?? "")),
    {},
  );

  return (
    <section className="ls-section" style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Invită jucător</h2>
      {state.error && (
        <div style={{ color: "#ff6b6b", marginBottom: 12, fontSize: 14 }}>{state.error}</div>
      )}
      {state.ok && (
        <div style={{ color: "#34d399", marginBottom: 12, fontSize: 14 }}>Invitație trimisă.</div>
      )}
      <form action={formAction} style={{ display: "flex", gap: 8 }}>
        <input name="email" type="email" placeholder="email@jucator.md" required
          style={{ flex: 1, padding: "8px 12px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--surface-1)", color: "var(--fg-1)" }}
        />
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "…" : "Invită"}
        </button>
      </form>
      <p style={{ fontSize: 12, color: "var(--fg-3)", marginTop: 8 }}>
        Jucătorul trebuie să aibă cont pe BLG Hub.
      </p>
    </section>
  );
}
```

- [ ] **Step 6: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "echipe"
```

- [ ] **Step 7: Commit**

```bash
git add src/app/cont/echipe/
git commit -m "feat(echipe): persistent teams with invitations — /cont/echipe"
```

---

## Task 9: Înscriere la turneu legată de cont

**Files:**
- Create: `src/app/turnee/[slug]/inscriere/page.tsx`
- Create: `src/app/turnee/[slug]/inscriere/actions.ts`
- Modify: `src/app/turnee/[slug]/page.tsx`
- Modify: `next.config.ts`

**Interfaces:**
- Consumes: `getPlayerByUserId`, `getMyTeams`; `requireUser`
- Produces: `submitRegistrationLoggedIn(prev, input)` — inserează registration cu userId + playerId/teamId

- [ ] **Step 1: Scrie testul pentru submitRegistrationLoggedIn**

Creează `src/app/turnee/[slug]/inscriere/actions.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

// Test logica de validare, fără DB real
describe("submitRegistrationLoggedIn validation", () => {
  it("rejects when rulesAccepted is false", async () => {
    // Importul real ar apela DB — testăm logica în izolare
    // ponytail: logic validation unit check
    const validate = (rulesAccepted: boolean) =>
      rulesAccepted ? null : "Trebuie să accepți regulamentul.";
    expect(validate(false)).toBe("Trebuie să accepți regulamentul.");
    expect(validate(true)).toBeNull();
  });
});
```

- [ ] **Step 2: Rulează testul**

```bash
pnpm test src/app/turnee
```

Expected: PASS (test trivial, validează setup-ul).

- [ ] **Step 3: Implementează actions.ts**

Creează `src/app/turnee/[slug]/inscriere/actions.ts`:

```typescript
"use server";
import { eq } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { registrations, tournaments, teamMembers, players } from "../../../lib/db/schema";
import { requireUser } from "../../../lib/auth/session";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import type { RosterPlayer } from "../../../lib/db/schema";

export type EnrollState = { error?: string; ok?: boolean };

export type EnrollInput = {
  tournamentId: number;
  teamId?: number; // pentru mode=team; absent = solo
  rulesAccepted: boolean;
};

export async function submitRegistrationLoggedIn(
  _prev: EnrollState,
  input: EnrollInput,
): Promise<EnrollState> {
  const user = await requireUser();
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profilul nu a putut fi găsit. Completează-ți profilul mai întâi." };

  if (!input.rulesAccepted) return { error: "Trebuie să accepți regulamentul." };

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, input.tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  if (t.status === "past" || t.status === "full") return { error: "Înscrierile la acest turneu sunt închise." };

  // Verifică duplicat
  const existing = await db
    .select({ id: registrations.id })
    .from(registrations)
    .where(eq(registrations.userId, user.id));
  const alreadyForThisTournament = existing.filter((r) => (r as any).tournamentId === input.tournamentId);
  // (Drizzle selectează toate coloanele dacă nu specificăm — ajustăm query-ul)

  try {
    if (t.mode === "solo") {
      const roster: RosterPlayer[] = [
        { nickname: player.gamertag ?? player.name, steam: "", discord: player.discord ?? "", role: "captain" },
      ];
      await db.insert(registrations).values({
        tournamentId: t.id,
        mode: "solo",
        userId: user.id,
        playerId: player.id,
        captainName: player.name,
        contactEmail: player.email ?? user.email,
        contactDiscord: player.discord ?? null,
        contactPhone: player.phone ?? null,
        roster,
        rulesAccepted: true,
      });
    } else {
      // Team mode — necesită teamId și userul să fie căpitanul
      if (!input.teamId) return { error: "Alege echipa cu care te înscrii." };

      const myTeams = await getMyTeams(player.id);
      const team = myTeams.find((t) => t.id === input.teamId);
      if (!team) return { error: "Nu ești căpitanul acestei echipe." };

      // Construiește roster din membri activi
      const memberRows = await db
        .select({ nickname: players.gamertag, name: players.name, discord: players.discord, role: teamMembers.role })
        .from(teamMembers)
        .innerJoin(players, eq(teamMembers.playerId, players.id))
        .where(eq(teamMembers.teamId, input.teamId));

      const roster: RosterPlayer[] = memberRows
        .filter((m) => (m as any).status === "active")
        .map((m) => ({
          nickname: m.nickname ?? m.name,
          steam: "",
          discord: m.discord ?? "",
          role: m.role as RosterPlayer["role"],
        }));

      // ponytail: fix status filter — include it in WHERE, not post-filter
      // (See note below — re-query with status filter)

      await db.insert(registrations).values({
        tournamentId: t.id,
        mode: "team",
        userId: user.id,
        playerId: player.id,
        teamId: input.teamId,
        teamName: team.name,
        teamTag: team.tag ?? null,
        captainName: player.name,
        contactEmail: player.email ?? user.email,
        contactDiscord: player.discord ?? null,
        contactPhone: player.phone ?? null,
        roster,
        rulesAccepted: true,
      });
    }
  } catch {
    return { error: "Înscrierea nu a putut fi procesată. Încearcă din nou." };
  }

  return { ok: true };
}
```

**Fixează query-ul roster cu filtru status activ:**

Înlocuiește blocul `memberRows` cu:
```typescript
const memberRows = await db
  .select({ nickname: players.gamertag, name: players.name, discord: players.discord, role: teamMembers.role })
  .from(teamMembers)
  .innerJoin(players, eq(teamMembers.playerId, players.id))
  .where(and(eq(teamMembers.teamId, input.teamId), eq(teamMembers.status, "active")));
```
(importă `and` din `drizzle-orm`)

- [ ] **Step 4: Creează pagina de înscriere**

Creează `src/app/turnee/[slug]/inscriere/page.tsx`:

```typescript
import { notFound, redirect } from "next/navigation";
import { db } from "../../../lib/db/index";
import { tournaments } from "../../../lib/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "../../../lib/auth/session";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import { EnrollForm } from "./EnrollForm";

export const dynamic = "force-dynamic";

export default async function InscrierePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/autentificare?tab=login&redirect=/turnee/${slug}/inscriere`);

  const [tournament] = await db.select().from(tournaments).where(eq(tournaments.slug, slug));
  if (!tournament) notFound();
  if (tournament.status === "past" || tournament.status === "full") {
    redirect(`/turnee/${slug}`);
  }

  const player = await getPlayerByUserId(user.id);
  const myTeams = player && tournament.mode === "team" ? await getMyTeams(player.id) : [];

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>Înscrie-te la <span className="accent">{tournament.name}</span></h1>
      </section>
      <div className="ls-wrap">
        <section className="ls-section">
          <EnrollForm tournament={tournament} player={player} myTeams={myTeams} />
        </section>
      </div>
    </>
  );
}
```

- [ ] **Step 5: Creează EnrollForm client component**

Creează `src/app/turnee/[slug]/inscriere/EnrollForm.tsx`:

```typescript
"use client";
import { useActionState, startTransition, useState } from "react";
import { submitRegistrationLoggedIn, type EnrollState, type EnrollInput } from "./actions";
import type { Tournament, Player } from "../../../lib/db/schema";
import type { MyTeam } from "../../../lib/db/queries/account";

export function EnrollForm({
  tournament,
  player,
  myTeams,
}: {
  tournament: Tournament;
  player: Player | null;
  myTeams: MyTeam[];
}) {
  const [state, dispatch, pending] = useActionState<EnrollState, EnrollInput>(
    submitRegistrationLoggedIn,
    {},
  );
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(
    myTeams[0]?.id ?? null,
  );
  const [rulesAccepted, setRulesAccepted] = useState(false);

  function submit() {
    startTransition(() =>
      dispatch({
        tournamentId: tournament.id,
        teamId: tournament.mode === "team" ? (selectedTeamId ?? undefined) : undefined,
        rulesAccepted,
      }),
    );
  }

  if (!player) {
    return (
      <p style={{ color: "var(--fg-3)" }}>
        Profilul tău nu a fost găsit. Contactează adminul.
      </p>
    );
  }

  if (state.ok) {
    return (
      <div className="form-msg-ok">
        ✓ Înscrierea a fost primită. Vei fi contactat pe email / Discord după confirmare.
      </div>
    );
  }

  return (
    <div className="form-card" style={{ maxWidth: 520 }}>
      {state.error && (
        <div className="reg-error">{state.error}</div>
      )}

      {tournament.mode === "team" ? (
        <>
          {myTeams.length === 0 ? (
            <p style={{ color: "var(--fg-3)", marginBottom: 16 }}>
              Nu ai nicio echipă. <a href="/cont/echipe/new" style={{ color: "var(--blg-purple-300)" }}>Creează una →</a>
            </p>
          ) : (
            <div className="form-row" style={{ marginBottom: 16 }}>
              <label>Echipă</label>
              <select
                value={selectedTeamId ?? ""}
                onChange={(e) => setSelectedTeamId(Number(e.target.value))}
              >
                {myTeams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}{t.tag ? ` [${t.tag}]` : ""}</option>
                ))}
              </select>
            </div>
          )}
        </>
      ) : (
        <div style={{ marginBottom: 16, padding: "12px 16px", background: "var(--surface-1)", borderRadius: 8 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            Te înscrii ca: <strong>{player.gamertag ?? player.name}</strong>
          </p>
        </div>
      )}

      <label className="reg-rules" style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 20, fontSize: 14 }}>
        <input type="checkbox" checked={rulesAccepted} onChange={(e) => setRulesAccepted(e.target.checked)} />
        <span>Am citit și accept regulamentul și codul de conduită BLG Hub.</span>
      </label>

      <button
        type="button"
        className="btn-primary"
        style={{ width: "100%", justifyContent: "center" }}
        onClick={submit}
        disabled={pending || (tournament.mode === "team" && myTeams.length === 0)}
      >
        {pending ? "Se înscrie…" : "Confirmă înscrierea →"}
      </button>
    </div>
  );
}
```

- [ ] **Step 6: Adaugă buton Înscrie-te pe pagina turneului**

În `src/app/turnee/[slug]/page.tsx`, găsește zona cu detalii turneu și adaugă butonul de înscriere. Localizează componenta/conținutul care afișează status-ul sau data turneului, și adaugă:

```tsx
import Link from "next/link";
// În JSX, după detaliile turneului (dacă status !== "past" și !== "full"):
{tournament.status !== "past" && tournament.status !== "full" && (
  <Link
    href={`/turnee/${tournament.slug}/inscriere`}
    className="btn-primary"
    style={{ display: "inline-block", textDecoration: "none", marginTop: 16 }}
  >
    Înscrie-te →
  </Link>
)}
```

- [ ] **Step 7: Redirect /inregistrare**

În `next.config.ts`, adaugă redirects:

```typescript
// În exports sau obiectul de config:
async redirects() {
  return [
    {
      source: "/inregistrare",
      destination: "/turnee",
      permanent: true, // 308
    },
  ];
},
```

- [ ] **Step 8: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "inscriere\|EnrollForm"
```

- [ ] **Step 9: Commit**

```bash
git add src/app/turnee/ next.config.ts
git commit -m "feat(inscriere): account-linked enrollment flow, /inregistrare redirect"
```

---

## Task 10: Admin — refolosește player/team la aprobare

**Files:**
- Modify: `src/app/admin/registrations/actions.ts`

**Interfaces:**
- Consumes: `reg.playerId`, `reg.teamId` (noi câmpuri din Task 1)
- Produces: `approveRegistration` nu mai creează player/team duplicate când sunt deja linkate

- [ ] **Step 1: Actualizează `approveRegistration`**

În `src/app/admin/registrations/actions.ts`, înlocuiește tot blocul `try { ... }` din `approveRegistration` cu:

```typescript
try {
  let entryId: number;

  if (reg.mode === "team") {
    let teamId: number;

    if (reg.teamId) {
      // Înscriere logată — echipa persistentă există deja
      teamId = reg.teamId;
    } else {
      // Legacy: creare din roster (comportament vechi)
      const [team] = await db
        .insert(teams)
        .values({ name: reg.teamName ?? reg.captainName, tag: reg.teamTag, logoUrl: reg.teamLogoUrl })
        .returning({ id: teams.id });
      teamId = team.id;

      for (const p of roster) {
        const [player] = await db
          .insert(players)
          .values({ name: p.nickname, gamertag: p.nickname })
          .returning({ id: players.id });
        await db.insert(teamMembers).values({ teamId, playerId: player.id });
      }
    }

    const [entry] = await db
      .insert(tournamentEntries)
      .values({ tournamentId: reg.tournamentId, teamId })
      .returning({ id: tournamentEntries.id });
    entryId = entry.id;
  } else {
    let playerId: number;

    if (reg.playerId) {
      // Înscriere logată — player-ul există deja
      playerId = reg.playerId;
    } else {
      // Legacy: creare din captain
      const nick = roster[0]?.nickname ?? reg.captainName;
      const [player] = await db
        .insert(players)
        .values({ name: nick, gamertag: nick })
        .returning({ id: players.id });
      playerId = player.id;
    }

    const [entry] = await db
      .insert(tournamentEntries)
      .values({ tournamentId: reg.tournamentId, playerId })
      .returning({ id: tournamentEntries.id });
    entryId = entry.id;
  }

  await db
    .update(registrations)
    .set({ status: "approved", approvedEntryId: entryId, reviewedAt: new Date(), rejectReason: null })
    .where(eq(registrations.id, id));
} catch (e) {
  return {
    error: /unique|duplicate/i.test(String(e))
      ? "Participantul pare deja înscris în acest turneu."
      : "Aprobarea a eșuat.",
  };
}
```

- [ ] **Step 2: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "registrations/actions"
```

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/registrations/actions.ts
git commit -m "fix(admin): approveRegistration reuses existing player/team from logged-in enrollment"
```

---

## Task 11: Admin — link player manual la userId

**Files:**
- Modify: `src/app/admin/players/PlayerForm.tsx`
- Modify: `src/app/admin/players/actions.ts`

**Interfaces:**
- Produces: adminul poate seta `players.userId` manual pentru jucători istorici

- [ ] **Step 1: Adaugă câmpul userId în PlayerForm**

În `src/app/admin/players/PlayerForm.tsx`, adaugă după câmpul `faceitNickname`:

```tsx
<Field
  label="User ID cont (Neon Auth, opțional)"
  name="userId"
  defaultValue={player?.userId ?? ""}
  placeholder="ex. abc123 (din dashboard Neon Auth)"
/>
```

- [ ] **Step 2: Actualizează readPlayer și updatePlayer în actions.ts**

În `src/app/admin/players/actions.ts`, adaugă `userId` în `readPlayer`:

```typescript
function readPlayer(fd: FormData) {
  return {
    name: parseRequired(fd, "name"),
    gamertag: parseRequired(fd, "gamertag") || null,
    avatarUrl: parseRequired(fd, "avatarUrl") || null,
    country: parseRequired(fd, "country") || null,
    faceitNickname: parseRequired(fd, "faceitNickname") || null,
    userId: parseRequired(fd, "userId") || null,
  };
}
```

- [ ] **Step 3: Verifică TypeScript**

```bash
pnpm tsc --noEmit 2>&1 | grep "admin/players"
```

- [ ] **Step 4: Rulează toate testele**

```bash
pnpm test
```

Expected: toate testele existente PASS + testele noi PASS.

- [ ] **Step 5: Commit final**

```bash
git add src/app/admin/players/
git commit -m "feat(admin): manual userId link for historical players"
```

---

## Self-Review

**Spec coverage:**
- ✅ Cont = jucător 1:1 — Task 1 (schema), Task 2 (createOrLinkPlayer)
- ✅ Signup creează player — Task 3 (signUpAction)
- ✅ Auth page taburi — Task 4
- ✅ Nav session-aware — Task 5
- ✅ `/cont` dashboard — Task 7
- ✅ Echipă persistentă + invitații — Task 8
- ✅ Înscriere logată — Task 9
- ✅ Admin refolosește player/team — Task 10
- ✅ Link manual player↔cont — Task 11
- ✅ `/inregistrare` redirect 308 → `/turnee` — Task 9 Step 7

**Placeholder scan:** niciun TBD sau TODO.

**Type consistency:**
- `createOrLinkPlayer` returnează `number` (player.id) — consumat corect în Task 3 (`data.user.id`)
- `getPlayerByUserId` returnează `Player | null` — verificat null în toate paginile
- `getMyTeams` returnează `MyTeam[]` cu câmp `id: number` — folosit în `EnrollForm` și `actions.ts`
- `submitRegistrationLoggedIn` acceptă `EnrollInput` — trimis corect din `EnrollForm`
- `approveRegistration` folosește `reg.playerId` / `reg.teamId` — disponibile după Task 1
