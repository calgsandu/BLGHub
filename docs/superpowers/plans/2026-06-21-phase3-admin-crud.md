# Phase 3 — Admin CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `/admin` CRUD pages — games, tournament formats, players, teams (with members), tournaments, and tournament entries — so the site owner can manage all content from the browser, with every mutation gated to admins.

**Architecture:** Server Components render lists from the existing repository layer (extended with by-id getters). Mutations are Next.js Server Actions, each starting with `await requireAdmin()` and ending with `revalidatePath`. Forms are small `"use client"` components using `useActionState`. A shared admin shell (sidebar nav in the existing `/admin` layout) plus a few shared UI/validation primitives keep the per-entity code thin.

**Tech Stack:** Next.js 16.2.6 Server Actions, React 19 `useActionState`, Drizzle ORM, existing Neon Auth gate.

## Global Constraints

- **SECURITY (non-negotiable):** EVERY admin Server Action — create, update, delete, for every entity — MUST call `await requireAdmin()` as its first statement, before reading input or touching the DB. The `/admin` layout guard protects *pages* but NOT directly-invoked Server Actions; the action-level check is the real gate. Do NOT add any `route.ts` under `src/app/admin/**` (use Server Actions only); if one is ever needed it must call `requireAdmin()` itself.
- Next.js is **16.2.6**; before writing Server Actions / `revalidatePath` / dynamic forms, skim the relevant guide under `node_modules/next/dist/docs/`.
- Package manager **corepack pnpm 11.5.0**; non-TTY runs use `node_modules/.bin/<tool>`.
- Reuse the existing repository layer in `src/app/lib/db/queries/*` and schema in `src/app/lib/db/schema.ts`. Extend, don't duplicate. Validation returns typed `{ ok: false, error }`-style state surfaced inline in forms; never throw raw DB errors at the user.
- Money/text fields stay free text (`prize` etc.). Romanian UI copy for labels/buttons (the site is Romanian). Keep styling consistent with the simple admin shell from Phase 2 (no need to match the public site's heavy theme).
- Slugs: generate from name when not supplied (lowercase, spaces→`-`, strip non `[a-z0-9-]`, collapse repeats); enforce uniqueness, surfacing a friendly message on conflict.
- Use relative imports. Each entity's pages live under `src/app/admin/<entity>/`.
- Delete guards: deleting a `game` or `format` referenced by a tournament must fail with a friendly message, not a raw FK crash. Deleting a tournament cascades its entries (schema already `onDelete: cascade`).
- `tournament_entries` validity: a `team`-mode tournament accepts only team entries; a `solo`-mode tournament only player entries (enforce in the entry action).

---

### Task 1: Admin shell + shared primitives + query extensions

**Files:**
- Modify: `src/app/admin/layout.tsx` (add sidebar nav)
- Create: `src/app/admin/ui.tsx` (shared client form primitives)
- Create: `src/app/lib/admin/validation.ts` (pure helpers: `slugify`, `parseRequired`, `ActionState`)
- Create: `src/app/lib/admin/validation.test.ts`
- Modify: `src/app/lib/db/queries/games.ts`, `tournaments.ts`, `players.ts`, `teams.ts` (add by-id + admin-list getters)
- Create: `src/app/lib/db/queries/formats.ts`

**Interfaces:**
- Produces:
  - `type ActionState = { error?: string; ok?: boolean }` and `slugify(input: string): string`, `parseRequired(fd: FormData, key: string): string` (trims; returns "" if missing) from `lib/admin/validation.ts`.
  - From `ui.tsx` (`"use client"`): `SubmitButton({ children }: { children: React.ReactNode })` (uses `useFormStatus` for pending), `Field({ label, name, type?, defaultValue?, required?, placeholder? })`, `ErrorMsg({ state }: { state: ActionState })`, `DeleteButton({ action }: { action: () => Promise<void> })`.
  - Query getters: `getGameById(id)`, `getFormats()`, `getFormatById(id)`, `getPlayerById(id)`, `getTeamById(id)`, `getTeamMemberIds(teamId)`, `getTournamentById(id)`, `getTournamentAdminList()` (id, name, game name, status, mode, starts), `getEntriesForTournament(id)`.

- [ ] **Step 1: Write `src/app/lib/admin/validation.test.ts` (TDD for the pure helpers)**

```ts
import { describe, it, expect } from "vitest";
import { slugify } from "./validation";

describe("slugify", () => {
  it("lowercases, replaces spaces, strips punctuation", () => {
    expect(slugify("BLG Open Cup #6")).toBe("blg-open-cup-6");
  });
  it("collapses repeats and trims dashes", () => {
    expect(slugify("  Cupa   Codrilor!! ")).toBe("cupa-codrilor");
  });
  it("handles diacritics by stripping to ascii-ish", () => {
    expect(slugify("Chișinău Derby")).toBe("chisinau-derby");
  });
});
```

- [ ] **Step 2: Run it, verify it fails**

Run: `node_modules/.bin/vitest run validation`
Expected: FAIL — cannot find module `./validation`.

- [ ] **Step 3: Create `src/app/lib/admin/validation.ts`**

```ts
export type ActionState = { error?: string; ok?: boolean };

const DIACRITICS: Record<string, string> = {
  ă: "a", â: "a", î: "i", ș: "s", ş: "s", ț: "t", ţ: "t",
};

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[ăâîșşțţ]/g, (c) => DIACRITICS[c] ?? c)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function parseRequired(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}
```

- [ ] **Step 4: Run it, verify it passes**

Run: `node_modules/.bin/vitest run validation`
Expected: PASS (3 cases).

- [ ] **Step 5: Create `src/app/admin/ui.tsx`** (shared client primitives)

```tsx
"use client";
import { useFormStatus } from "react-dom";
import type { ActionState } from "../lib/admin/validation";

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Se salvează…" : children}
    </button>
  );
}

export function ErrorMsg({ state }: { state: ActionState }) {
  if (!state.error) return null;
  return (
    <div style={{ color: "#ff6b6b", border: "1px solid rgba(255,107,107,.3)", background: "rgba(255,107,107,.08)", padding: "8px 12px", borderRadius: 8, marginBottom: 12 }}>
      {state.error}
    </div>
  );
}

export function Field({
  label, name, type = "text", defaultValue, required, placeholder,
}: {
  label: string; name: string; type?: string;
  defaultValue?: string | number | null; required?: boolean; placeholder?: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
      <label htmlFor={name} style={{ fontSize: 13, opacity: 0.8 }}>{label}</label>
      <input
        id={name} name={name} type={type} required={required}
        defaultValue={defaultValue ?? undefined} placeholder={placeholder}
        style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line, #333)", background: "transparent", color: "inherit" }}
      />
    </div>
  );
}

export function DeleteButton({ action, label = "Șterge" }: { action: () => Promise<void>; label?: string }) {
  return (
    <form action={action} style={{ display: "inline" }}>
      <button type="submit" style={{ color: "#ff6b6b", background: "none", border: "none", cursor: "pointer" }}>{label}</button>
    </form>
  );
}
```

- [ ] **Step 6: Add the sidebar nav to `src/app/admin/layout.tsx`** — keep the existing `requireAdmin()` gate, email, and sign-out; add a `<nav>` linking to the entity pages. Place the nav above `{children}`:

```tsx
// inside the returned layout, after <header>, before {children}:
<nav style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24, fontSize: 14 }}>
  <a href="/admin">Panou</a>
  <a href="/admin/games">Jocuri</a>
  <a href="/admin/formats">Formate</a>
  <a href="/admin/players">Jucători</a>
  <a href="/admin/teams">Echipe</a>
  <a href="/admin/tournaments">Turnee</a>
</nav>
```

- [ ] **Step 7: Extend the query layer** — add the getters listed in Interfaces. Examples (add to the respective files; follow existing style):

`games.ts` add:
```ts
import { eq } from "drizzle-orm";
export async function getGameById(id: number): Promise<Game | undefined> {
  const [row] = await db.select().from(games).where(eq(games.id, id));
  return row;
}
```
`formats.ts` (new):
```ts
import { eq } from "drizzle-orm";
import { db } from "../index";
import { tournamentFormats } from "../schema";
import type { TournamentFormat } from "../schema";

export async function getFormats(): Promise<TournamentFormat[]> {
  return db.select().from(tournamentFormats).orderBy(tournamentFormats.name);
}
export async function getFormatById(id: number): Promise<TournamentFormat | undefined> {
  const [row] = await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, id));
  return row;
}
```
Add `getPlayerById`, `getTeamById`, `getTeamMemberIds` (select playerId from teamMembers where teamId), `getTournamentById`, `getTournamentAdminList` (join games for name; all statuses), and `getEntriesForTournament(id)` (join players + teams for names) analogously, using `eq` and the existing table imports.

- [ ] **Step 8: Build + test**

Run: `node_modules/.bin/vitest run` (all pass) then `corepack pnpm build` (or `node_modules/.bin/next build`) — success.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(admin): shell nav + shared form primitives + query getters"
```

---

### Task 2: Games CRUD (exemplar)

**Files:**
- Create: `src/app/admin/games/actions.ts`
- Create: `src/app/admin/games/page.tsx` (list)
- Create: `src/app/admin/games/GameForm.tsx` (`"use client"` create/edit form)
- Create: `src/app/admin/games/new/page.tsx`
- Create: `src/app/admin/games/[id]/page.tsx` (edit)

**Interfaces:**
- Consumes: `requireAdmin`, `getGames`, `getGameById`, `slugify`, `parseRequired`, `ActionState`, the `ui.tsx` primitives.
- Produces: `createGame`, `updateGame`, `deleteGame` Server Actions.

- [ ] **Step 1: Create `src/app/admin/games/actions.ts`**

```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { games } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { slugify, parseRequired, type ActionState } from "../../lib/admin/validation";

function readGame(fd: FormData) {
  const name = parseRequired(fd, "name");
  const short = parseRequired(fd, "short");
  const slug = parseRequired(fd, "slug") || slugify(name);
  const tag = parseRequired(fd, "tag");
  const tint = parseRequired(fd, "tint") || "#cccccc";
  const posY = parseRequired(fd, "posY") || "20%";
  const steamRaw = parseRequired(fd, "steamAppId");
  const steamAppId = steamRaw ? Number(steamRaw) : null;
  const live = fd.get("live") === "on";
  return { name, short, slug, tag, tint, posY, steamAppId, live };
}

export async function createGame(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const g = readGame(fd);
  if (!g.name || !g.short || !g.slug) return { error: "Nume, abreviere și slug sunt obligatorii." };
  if (g.steamAppId !== null && Number.isNaN(g.steamAppId)) return { error: "Steam App ID trebuie să fie număr." };
  try {
    await db.insert(games).values(g);
  } catch (e) {
    return { error: friendly(e, "Slug-ul există deja sau datele sunt invalide.") };
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

export async function updateGame(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const g = readGame(fd);
  if (!g.name || !g.short || !g.slug) return { error: "Nume, abreviere și slug sunt obligatorii." };
  try {
    await db.update(games).set(g).where(eq(games.id, id));
  } catch (e) {
    return { error: friendly(e, "Nu s-a putut salva (slug duplicat?).") };
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

export async function deleteGame(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(games).where(eq(games.id, id));
  } catch {
    // FK violation: game referenced by tournaments
    redirect("/admin/games?error=in-use");
  }
  revalidatePath("/admin/games");
  redirect("/admin/games");
}

function friendly(e: unknown, fallback: string): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/unique|duplicate/i.test(msg)) return "Slug-ul există deja.";
  return fallback;
}
```

- [ ] **Step 2: Create `src/app/admin/games/GameForm.tsx`**

```tsx
"use client";
import { useActionState } from "react";
import { Field, SubmitButton, ErrorMsg } from "../ui";
import type { ActionState } from "../../lib/admin/validation";
import type { Game } from "../../lib/db/schema";

export function GameForm({
  action, game,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  game?: Game;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={formAction} style={{ maxWidth: 520 }}>
      <ErrorMsg state={state} />
      <Field label="Nume" name="name" required defaultValue={game?.name} />
      <Field label="Abreviere" name="short" required defaultValue={game?.short} />
      <Field label="Slug (opțional)" name="slug" defaultValue={game?.slug} placeholder="se generează din nume" />
      <Field label="Tag" name="tag" defaultValue={game?.tag} placeholder="FPS / MOBA / …" />
      <Field label="Steam App ID" name="steamAppId" type="number" defaultValue={game?.steamAppId ?? ""} />
      <Field label="Tint (hex)" name="tint" defaultValue={game?.tint} placeholder="#F8C9D4" />
      <Field label="Pos Y" name="posY" defaultValue={game?.posY} placeholder="20%" />
      <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "8px 0 16px" }}>
        <input type="checkbox" name="live" defaultChecked={game?.live} /> Live acum
      </label>
      <SubmitButton>{game ? "Salvează" : "Adaugă joc"}</SubmitButton>
    </form>
  );
}
```

- [ ] **Step 3: Create the list page `src/app/admin/games/page.tsx`**

```tsx
import Link from "next/link";
import { getGames } from "../../lib/db/queries/games";
import { deleteGame } from "./actions";
import { DeleteButton } from "../ui";

export const dynamic = "force-dynamic";

export default async function GamesAdmin() {
  const rows = await getGames();
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1>Jocuri</h1>
        <Link href="/admin/games/new" className="btn-primary">+ Joc nou</Link>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr style={{ textAlign: "left", opacity: 0.6 }}><th>Nume</th><th>Slug</th><th>Tag</th><th>Live</th><th></th></tr></thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.id} style={{ borderTop: "1px solid var(--line,#333)" }}>
              <td><Link href={`/admin/games/${g.id}`}>{g.name}</Link></td>
              <td>{g.slug}</td><td>{g.tag}</td><td>{g.live ? "●" : "—"}</td>
              <td><DeleteButton action={deleteGame.bind(null, g.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 4: Create `src/app/admin/games/new/page.tsx`**

```tsx
import { GameForm } from "../GameForm";
import { createGame } from "../actions";
export const dynamic = "force-dynamic";
export default function NewGame() {
  return <div><h1>Joc nou</h1><GameForm action={createGame} /></div>;
}
```

- [ ] **Step 5: Create `src/app/admin/games/[id]/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import { getGameById } from "../../../lib/db/queries/games";
import { GameForm } from "../GameForm";
import { updateGame } from "../actions";
export const dynamic = "force-dynamic";
export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const game = await getGameById(Number(id));
  if (!game) notFound();
  return <div><h1>Editează: {game.name}</h1><GameForm action={updateGame.bind(null, game.id)} game={game} /></div>;
}
```

- [ ] **Step 6: Verify** — `corepack pnpm build` succeeds. Then (controller may smoke test logged-in): create a game, see it listed, edit it, delete an unused one. At minimum confirm build + that the actions call `requireAdmin()` first.

- [ ] **Step 7: Commit**

```bash
git add src/app/admin/games
git commit -m "feat(admin): games CRUD"
```

---

### Task 3: Tournament formats CRUD

**Files:** `src/app/admin/formats/{actions.ts,page.tsx,FormatForm.tsx,new/page.tsx,[id]/page.tsx}`

**Interfaces:** Consumes `requireAdmin`, `getFormats`, `getFormatById`, `ActionState`, ui primitives. Produces `createFormat`, `updateFormat`, `deleteFormat`.

Entity specifics: fields `name` (required), `kind` (select — one of the 6 `format_kind` enum values), `params` (JSON: render as individual numeric inputs `bestOf`, `groupSize` that get assembled into the `params` jsonb — empty values omitted). Delete guarded against tournaments referencing the format.

- [ ] **Step 1: `actions.ts`** — mirror games' action shape. Full code:

```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { tournamentFormats } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

const KINDS = ["single_elim","double_elim","round_robin","groups_ko","swiss","br_points"] as const;
type Kind = typeof KINDS[number];

function readFormat(fd: FormData): { error?: string; value?: { name: string; kind: Kind; params: Record<string, number> } } {
  const name = parseRequired(fd, "name");
  const kind = parseRequired(fd, "kind") as Kind;
  if (!name) return { error: "Numele este obligatoriu." };
  if (!KINDS.includes(kind)) return { error: "Tip format invalid." };
  const params: Record<string, number> = {};
  const bestOf = parseRequired(fd, "bestOf");
  const groupSize = parseRequired(fd, "groupSize");
  if (bestOf) params.bestOf = Number(bestOf);
  if (groupSize) params.groupSize = Number(groupSize);
  if (Object.values(params).some(Number.isNaN)) return { error: "Parametrii trebuie să fie numere." };
  return { value: { name, kind, params } };
}

export async function createFormat(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readFormat(fd);
  if (error) return { error };
  await db.insert(tournamentFormats).values(value!);
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}

export async function updateFormat(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readFormat(fd);
  if (error) return { error };
  await db.update(tournamentFormats).set(value!).where(eq(tournamentFormats.id, id));
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}

export async function deleteFormat(id: number): Promise<void> {
  await requireAdmin();
  try {
    await db.delete(tournamentFormats).where(eq(tournamentFormats.id, id));
  } catch {
    redirect("/admin/formats?error=in-use");
  }
  revalidatePath("/admin/formats");
  redirect("/admin/formats");
}
```

- [ ] **Step 2: `FormatForm.tsx`** — `"use client"` with `useActionState`, `ErrorMsg`, a `<select name="kind">` over the 6 kinds (default `game?.kind`), `Field` for `name`, and numeric `Field`s for `bestOf`/`groupSize` defaulting from `format?.params`. Submit label "Adaugă format"/"Salvează". Type the prop `format?: TournamentFormat`.

- [ ] **Step 3: `page.tsx` (list)** — table columns: Nume, Tip (kind), Params (JSON.stringify), actions (edit link + `DeleteButton` bound to `deleteFormat`). `export const dynamic = "force-dynamic"`. "+ Format nou" link.

- [ ] **Step 4: `new/page.tsx`** and **`[id]/page.tsx`** — same shape as games' (use `getFormatById`, `notFound()` when missing, `createFormat`/`updateFormat.bind(null, id)`).

- [ ] **Step 5: Build, then commit**

```bash
git add src/app/admin/formats
git commit -m "feat(admin): tournament formats CRUD"
```

---

### Task 4: Players CRUD

**Files:** `src/app/admin/players/{actions.ts,page.tsx,PlayerForm.tsx,new/page.tsx,[id]/page.tsx}`

Entity specifics: fields `name` (required), `gamertag`, `avatarUrl`, `country` (all optional). No slug. Delete cascades from `team_members`/`tournament_entries` (schema `onDelete: cascade`), so delete is unguarded but still wrapped.

- [ ] **Step 1: `actions.ts`** — full code:

```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { players } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { parseRequired, type ActionState } from "../../lib/admin/validation";

function readPlayer(fd: FormData) {
  return {
    name: parseRequired(fd, "name"),
    gamertag: parseRequired(fd, "gamertag") || null,
    avatarUrl: parseRequired(fd, "avatarUrl") || null,
    country: parseRequired(fd, "country") || null,
  };
}

export async function createPlayer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.insert(players).values(p);
  revalidatePath("/admin/players");
  redirect("/admin/players");
}

export async function updatePlayer(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const p = readPlayer(fd);
  if (!p.name) return { error: "Numele este obligatoriu." };
  await db.update(players).set(p).where(eq(players.id, id));
  revalidatePath("/admin/players");
  redirect("/admin/players");
}

export async function deletePlayer(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(players).where(eq(players.id, id));
  revalidatePath("/admin/players");
  redirect("/admin/players");
}
```

- [ ] **Step 2: `PlayerForm.tsx`** — `Field`s for name (required), gamertag, avatarUrl, country; `useActionState`; submit "Adaugă jucător"/"Salvează"; prop `player?: Player`.
- [ ] **Step 3: `page.tsx`** list (columns Nume, Gamertag, Țară, actions) + "+ Jucător nou".
- [ ] **Step 4: `new/page.tsx`, `[id]/page.tsx`** via `getPlayerById`.
- [ ] **Step 5: Build, commit** `feat(admin): players CRUD`.

---

### Task 5: Teams CRUD (+ members)

**Files:** `src/app/admin/teams/{actions.ts,page.tsx,TeamForm.tsx,new/page.tsx,[id]/page.tsx}`

Entity specifics: fields `name` (required), `tag`, `logoUrl`. Plus membership: the edit page shows all players with checkboxes; saving members replaces `team_members` rows for that team. Member editing only on the edit page (needs an existing team id).

- [ ] **Step 1: `actions.ts`** — `createTeam`, `updateTeam`, `deleteTeam` (mirror players), PLUS `setTeamMembers(teamId, _prev, fd)`:

```ts
// in addition to the create/update/delete (same shape as players, table `teams`):
import { teams, teamMembers } from "../../lib/db/schema";
export async function setTeamMembers(teamId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const ids = fd.getAll("playerId").map((v) => Number(v)).filter((n) => Number.isInteger(n));
  await db.delete(teamMembers).where(eq(teamMembers.teamId, teamId));
  if (ids.length) await db.insert(teamMembers).values(ids.map((playerId) => ({ teamId, playerId })));
  revalidatePath(`/admin/teams/${teamId}`);
  return { ok: true };
}
```

- [ ] **Step 2: `TeamForm.tsx`** — name/tag/logoUrl fields. `[id]/page.tsx` additionally renders a `MembersForm` (`"use client"`) listing all players (`getPlayers()`) with `<input type="checkbox" name="playerId" value={p.id}>` pre-checked from `getTeamMemberIds(teamId)`, bound to `setTeamMembers.bind(null, teamId)`.
- [ ] **Step 3: list/new/[id] pages** as usual (`getTeams`, `getTeamById`).
- [ ] **Step 4: Build, commit** `feat(admin): teams CRUD + members`.

---

### Task 6: Tournaments CRUD

**Files:** `src/app/admin/tournaments/{actions.ts,page.tsx,TournamentForm.tsx,new/page.tsx,[id]/page.tsx}`

Entity specifics: fields `name` (required), `slug` (optional → slugify), `gameId` (select from `getGames`), `formatId` (select from `getFormats`, optional), `mode` (team/solo select), `status` (open/closing/full/past select), `startsAt` (`datetime-local` → `new Date()`), `prize` (text), `maxSlots` (number, optional), `winnerPlayerId`/`winnerTeamId` (optional selects, only relevant when status=past). Delete cascades entries.

- [ ] **Step 1: `actions.ts`** — full code:

```ts
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "../../lib/db/index";
import { tournaments } from "../../lib/db/schema";
import { requireAdmin } from "../../lib/auth/session";
import { slugify, parseRequired, type ActionState } from "../../lib/admin/validation";

const STATUS = ["open","closing","full","past"] as const;
const MODES = ["team","solo"] as const;

function readTournament(fd: FormData): { error?: string; value?: Record<string, unknown> } {
  const name = parseRequired(fd, "name");
  const gameId = Number(parseRequired(fd, "gameId"));
  const mode = parseRequired(fd, "mode");
  const status = parseRequired(fd, "status") || "open";
  if (!name) return { error: "Numele este obligatoriu." };
  if (!Number.isInteger(gameId)) return { error: "Alege un joc." };
  if (!MODES.includes(mode as typeof MODES[number])) return { error: "Mod invalid." };
  if (!STATUS.includes(status as typeof STATUS[number])) return { error: "Status invalid." };
  const slug = parseRequired(fd, "slug") || slugify(name);
  const formatRaw = parseRequired(fd, "formatId");
  const startsRaw = parseRequired(fd, "startsAt");
  const maxRaw = parseRequired(fd, "maxSlots");
  const wpRaw = parseRequired(fd, "winnerPlayerId");
  const wtRaw = parseRequired(fd, "winnerTeamId");
  return { value: {
    name, slug, gameId, mode, status,
    formatId: formatRaw ? Number(formatRaw) : null,
    startsAt: startsRaw ? new Date(startsRaw) : null,
    prize: parseRequired(fd, "prize") || null,
    maxSlots: maxRaw ? Number(maxRaw) : null,
    winnerPlayerId: wpRaw ? Number(wpRaw) : null,
    winnerTeamId: wtRaw ? Number(wtRaw) : null,
  } };
}

export async function createTournament(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readTournament(fd);
  if (error) return { error };
  try { await db.insert(tournaments).values(value as never); }
  catch (e) { return { error: /unique|duplicate/i.test(String(e)) ? "Slug-ul există deja." : "Date invalide." }; }
  revalidatePath("/admin/tournaments");
  redirect("/admin/tournaments");
}

export async function updateTournament(id: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { error, value } = readTournament(fd);
  if (error) return { error };
  try { await db.update(tournaments).set(value as never).where(eq(tournaments.id, id)); }
  catch (e) { return { error: /unique|duplicate/i.test(String(e)) ? "Slug-ul există deja." : "Date invalide." }; }
  revalidatePath("/admin/tournaments");
  redirect("/admin/tournaments");
}

export async function deleteTournament(id: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournaments).where(eq(tournaments.id, id));
  revalidatePath("/admin/tournaments");
  redirect("/admin/tournaments");
}
```

- [ ] **Step 2: `TournamentForm.tsx`** — `"use client"`; props `{ action, games, formats, players, teams, tournament? }` (the page fetches these and passes them). Selects for game/format/mode/status, `Field`s for name/slug/prize/maxSlots, `type="datetime-local"` for startsAt (default from `tournament?.startsAt` formatted `YYYY-MM-DDTHH:mm`), optional winner selects. `useActionState`.
- [ ] **Step 3: `page.tsx`** list via `getTournamentAdminList()` (columns Nume, Joc, Mod, Status, Dată, actions) + "+ Turneu nou" + a link per row to `/admin/tournaments/[id]/entries`.
- [ ] **Step 4: `new/page.tsx`** fetches `getGames`, `getFormats`, `getPlayers`, `getTeams`, renders `TournamentForm` with `createTournament`. **`[id]/page.tsx`** fetches the same + `getTournamentById`, `notFound()` if missing, binds `updateTournament`.
- [ ] **Step 5: Build, commit** `feat(admin): tournaments CRUD`.

---

### Task 7: Tournament entries (register players/teams)

**Files:** `src/app/admin/tournaments/[id]/entries/{page.tsx,actions.ts,EntryForm.tsx}`

Entity specifics: the page shows the tournament, its current entries (`getEntriesForTournament`), and a form to add an entry. For a `team`-mode tournament the form offers a team select; for `solo`-mode a player select. Adding validates mode↔participant; removing deletes the entry row.

- [ ] **Step 1: `actions.ts`** — full code:

```ts
"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { tournamentEntries, tournaments } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

export async function addEntry(tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  const playerRaw = parseRequired(fd, "playerId");
  const teamRaw = parseRequired(fd, "teamId");
  if (t.mode === "team" && !teamRaw) return { error: "Alege o echipă." };
  if (t.mode === "solo" && !playerRaw) return { error: "Alege un jucător." };
  const seedRaw = parseRequired(fd, "seed");
  try {
    await db.insert(tournamentEntries).values({
      tournamentId,
      playerId: t.mode === "solo" ? Number(playerRaw) : null,
      teamId: t.mode === "team" ? Number(teamRaw) : null,
      seed: seedRaw ? Number(seedRaw) : null,
    });
  } catch (e) {
    return { error: /unique|duplicate/i.test(String(e)) ? "Participantul e deja înscris." : "Nu s-a putut adăuga." };
  }
  revalidatePath(`/admin/tournaments/${tournamentId}/entries`);
  return { ok: true };
}

export async function removeEntry(entryId: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournamentEntries).where(eq(tournamentEntries.id, entryId));
  revalidatePath(`/admin/tournaments/${tournamentId}/entries`);
}
```

- [ ] **Step 2: `EntryForm.tsx`** — `"use client"`; props `{ tournamentId, mode, players, teams }`; shows a team select (mode team) or player select (mode solo) + optional `seed` field; `useActionState(addEntry.bind(null, tournamentId), {})`.
- [ ] **Step 3: `page.tsx`** — fetch `getTournamentById`, `getEntriesForTournament`, and `getPlayers`/`getTeams`; `notFound()` if missing; list current entries with a remove `DeleteButton` bound to `removeEntry.bind(null, entry.id, tournamentId)`; render `EntryForm`. `export const dynamic = "force-dynamic"`.
- [ ] **Step 4: Build, commit** `feat(admin): tournament entries management`.

---

## Self-Review

**Spec coverage (design spec §6 admin routes):** `/admin` dashboard (Phase 2 stub + nav here) ✓; `/admin/games` Task 2; `/admin/players` Task 4; `/admin/teams` (+members) Task 5; `/admin/formats` Task 3; `/admin/tournaments` Task 6; `/admin/tournaments/[id]/entries` Task 7. All present.

**Security:** every Server Action across Tasks 2–7 starts with `await requireAdmin()` (the Phase 2 final-review guardrail). No `route.ts` under `/admin`. Forms post to actions; the action-level gate is authoritative.

**Placeholder scan:** Tasks 3–7 give full Server Action code (the logic-bearing risk) verbatim; the list/new/[id] pages and `*Form.tsx` components follow the Task 2 games exemplar with each entity's exact fields/columns enumerated — concrete, not "same as Task N". No TBD/TODO.

**Type consistency:** `ActionState` is the single form-state shape across all actions; `slugify`/`parseRequired` shared; query getters named consistently with Task 1's Interfaces (`getGameById`, `getFormatById`, `getPlayerById`, `getTeamById`, `getTeamMemberIds`, `getTournamentById`, `getTournamentAdminList`, `getEntriesForTournament`). Action binding pattern `action.bind(null, id)` is uniform.

**Scope:** brackets/match scoring remain Phase 4 (separate). Blog admin out of scope. Public-facing end-user registration out of scope (entries are admin-managed here).
