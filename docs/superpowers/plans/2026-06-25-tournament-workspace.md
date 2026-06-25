# Tournament Workspace (Sub-project C) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three disjoint tournament admin routes with a single tabbed workspace (Setup · Participanți+Seeding · Bracket · Live · Rezultate), add drag-drop seeding, polish the single-elim bracket, and add a read-only results view.

**Architecture:** Nested route-segment tabs under `src/app/admin/tournaments/[id]/` — a shared `layout.tsx` renders the header + tab nav; each tab is its own server-component segment. One client island (`SeedingList`) consumes `@dnd-kit`. Two pure helpers (`computeReseed`, `deriveStandings`) are TDD-unit-tested; everything else is presentational and verified live.

**Tech Stack:** Next.js 16.2.6 (app router, Turbopack), React 19, Drizzle + Neon, `@dnd-kit/*`, vitest.

## Global Constraints

- Package manager: corepack **pnpm 11.5.0**. Use `node_modules/.bin/<tool>` for non-TTY runs (vitest, next, tsx, drizzle-kit).
- This Next.js has breaking changes vs training data — read `node_modules/next/dist/docs/` before Next-specific code (per AGENTS.md).
- No `route.ts` under `/admin`. **Every Server Action begins with `await requireAdmin()`.**
- Admin gate: `requireAdmin()` from `src/app/lib/auth/session`.
- DB routes are `force-dynamic`.
- No schema changes in C. `tournament_entries.seed` (nullable int) already exists.
- Romanian UI copy, consistent with existing admin (`adm-*` classes in `src/app/admin/admin.css`).
- Restart `pnpm dev` fresh before live verification (Turbopack server-action staleness after long HMR).

---

### Task 1: Pure helpers + deps

**Files:**
- Create: `src/app/lib/tournament/workspace.ts`
- Test: `src/app/lib/tournament/workspace.test.ts`
- Modify: `package.json` (add `@dnd-kit/*` deps)

**Interfaces:**
- Produces:
  - `computeReseed(orderedEntryIds: number[]): { entryId: number; seed: number }[]`
  - `deriveStandings(matches: MatchView[]): Standings` where
    `type Standings = { champion: string | null; rounds: { round: number; label: string; matches: StandingMatch[] }[] }`
    and `type StandingMatch = { p1: string | null; p2: string | null; score1: number | null; score2: number | null; winner: string | null }`.
  - Imports `MatchView` from `src/app/lib/db/queries/matches`.

- [ ] **Step 1: Write the failing test**

```ts
// src/app/lib/tournament/workspace.test.ts
import { describe, it, expect } from "vitest";
import { computeReseed, deriveStandings } from "./workspace";
import type { MatchView } from "../db/queries/matches";

describe("computeReseed", () => {
  it("maps order to contiguous seeds starting at 1", () => {
    expect(computeReseed([30, 10, 20])).toEqual([
      { entryId: 30, seed: 1 },
      { entryId: 10, seed: 2 },
      { entryId: 20, seed: 3 },
    ]);
  });
  it("handles a single entry", () => {
    expect(computeReseed([7])).toEqual([{ entryId: 7, seed: 1 }]);
  });
  it("preserves the given order and length", () => {
    const out = computeReseed([5, 4, 3, 2, 1]);
    expect(out.map((o) => o.entryId)).toEqual([5, 4, 3, 2, 1]);
    expect(out).toHaveLength(5);
  });
});

function m(p: Partial<MatchView> & Pick<MatchView, "round" | "bracket" | "participants">): MatchView {
  return {
    id: 1, roundLabel: null, position: 0, bestOf: 1, status: "done",
    streamUrl: null, nextMatchId: null, ...p,
  } as MatchView;
}

describe("deriveStandings", () => {
  it("returns no champion for an empty bracket", () => {
    expect(deriveStandings([])).toEqual({ champion: null, rounds: [] });
  });
  it("takes the champion from the done final match winner", () => {
    const matches: MatchView[] = [
      m({ round: 1, roundLabel: "Semifinale", bracket: "winners", participants: [
        { slot: 1, entryId: 1, name: "A", score: 2, isWinner: true },
        { slot: 2, entryId: 2, name: "B", score: 1, isWinner: false },
      ] }),
      m({ round: 2, roundLabel: "Finală", bracket: "final", participants: [
        { slot: 1, entryId: 1, name: "A", score: 3, isWinner: true },
        { slot: 2, entryId: 3, name: "C", score: 0, isWinner: false },
      ] }),
    ];
    const s = deriveStandings(matches);
    expect(s.champion).toBe("A");
    expect(s.rounds.map((r) => r.label)).toEqual(["Semifinale", "Finală"]);
    expect(s.rounds[0].matches[0]).toEqual({ p1: "A", p2: "B", score1: 2, score2: 1, winner: "A" });
  });
  it("yields no champion while the final is not done", () => {
    const matches: MatchView[] = [
      m({ round: 1, roundLabel: "Finală", bracket: "final", status: "pending", participants: [
        { slot: 1, entryId: 1, name: "A", score: null, isWinner: false },
        { slot: 2, entryId: 2, name: "B", score: null, isWinner: false },
      ] }),
    ];
    expect(deriveStandings(matches).champion).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/workspace.test.ts`
Expected: FAIL — `computeReseed`/`deriveStandings` not exported (module missing).

- [ ] **Step 3: Write minimal implementation**

```ts
// src/app/lib/tournament/workspace.ts
import type { MatchView } from "../db/queries/matches";

export function computeReseed(orderedEntryIds: number[]): { entryId: number; seed: number }[] {
  return orderedEntryIds.map((entryId, i) => ({ entryId, seed: i + 1 }));
}

export type StandingMatch = {
  p1: string | null;
  p2: string | null;
  score1: number | null;
  score2: number | null;
  winner: string | null;
};
export type Standings = {
  champion: string | null;
  rounds: { round: number; label: string; matches: StandingMatch[] }[];
};

export function deriveStandings(matches: MatchView[]): Standings {
  if (matches.length === 0) return { champion: null, rounds: [] };

  const finalMatch = matches.find((m) => m.bracket === "final" && m.status === "done");
  const champion = finalMatch
    ? finalMatch.participants.find((p) => p.isWinner)?.name ?? null
    : null;

  const roundNums = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const rounds = roundNums.map((round) => {
    const rms = matches.filter((m) => m.round === round).sort((a, b) => a.position - b.position);
    return {
      round,
      label: rms[0]?.roundLabel ?? `Runda ${round}`,
      matches: rms.map((mt): StandingMatch => {
        const p1 = mt.participants.find((p) => p.slot === 1);
        const p2 = mt.participants.find((p) => p.slot === 2);
        const winner = mt.participants.find((p) => p.isWinner)?.name ?? null;
        return {
          p1: p1?.name ?? null, p2: p2?.name ?? null,
          score1: p1?.score ?? null, score2: p2?.score ?? null,
          winner: mt.status === "done" ? winner : null,
        };
      }),
    };
  });
  return { champion, rounds };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/workspace.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Add @dnd-kit deps**

Run: `corepack pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`
Expected: deps added to `package.json`, lockfile updated, install succeeds.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/tournament/workspace.ts src/app/lib/tournament/workspace.test.ts package.json pnpm-lock.yaml
git commit -m "feat(workspace): pure helpers (computeReseed, deriveStandings) + @dnd-kit deps"
```

---

### Task 2: Workspace shell (layout + tabs + setup/live + redirect + links)

**Files:**
- Create: `src/app/admin/tournaments/[id]/layout.tsx`
- Create: `src/app/admin/tournaments/[id]/WorkspaceTabs.tsx`
- Create: `src/app/admin/tournaments/[id]/setup/page.tsx`
- Create: `src/app/admin/tournaments/[id]/live/page.tsx`
- Modify (replace body): `src/app/admin/tournaments/[id]/page.tsx` → redirect to `setup`
- Modify: `src/app/admin/tournaments/page.tsx` (row links → new segments)
- Modify: `src/app/admin/admin.css` (append tab-nav styles)

**Interfaces:**
- Consumes: `getTournamentById`, `getEntriesForTournament` from `lib/db/queries/tournaments`; `getMatchesForTournament` from `lib/db/queries/matches`; `deriveStandings` from `lib/tournament/workspace`.
- Produces: `<WorkspaceTabs id={number} />` (client). Tab segments: `setup`, `participants`, `bracket`, `live`, `results`.

- [ ] **Step 1: Create the client tab nav**

```tsx
// src/app/admin/tournaments/[id]/WorkspaceTabs.tsx
"use client";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const TABS = [
  { seg: "setup", label: "Setup" },
  { seg: "participants", label: "Participanți" },
  { seg: "bracket", label: "Bracket" },
  { seg: "live", label: "Live" },
  { seg: "results", label: "Rezultate" },
] as const;

export function WorkspaceTabs({ id }: { id: number }) {
  const active = useSelectedLayoutSegment() ?? "setup";
  return (
    <nav className="adm-tabs">
      {TABS.map((t) => (
        <Link
          key={t.seg}
          href={`/admin/tournaments/${id}/${t.seg}`}
          className={`adm-tab${active === t.seg ? " is-active" : ""}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
```

- [ ] **Step 2: Create the shared layout (header + tabs)**

```tsx
// src/app/admin/tournaments/[id]/layout.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../lib/db/queries/matches";
import { deriveStandings } from "../../../lib/tournament/workspace";
import { WorkspaceTabs } from "./WorkspaceTabs";

export const dynamic = "force-dynamic";

export default async function TournamentWorkspaceLayout({
  params, children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, matches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    getMatchesForTournament(tournamentId),
  ]);
  const champion = deriveStandings(matches).champion;

  return (
    <div>
      <Link href="/admin/tournaments" className="adm-back">← Înapoi la turnee</Link>
      <div className="adm-page-head">
        <div>
          <h1>{t.name}</h1>
          <p>
            {entries.length} participanți
            {champion && <> · 🏆 <strong>{champion}</strong></>}
          </p>
        </div>
      </div>
      <WorkspaceTabs id={tournamentId} />
      <div className="adm-tab-panel">{children}</div>
    </div>
  );
}
```

- [ ] **Step 3: Move the edit form into the Setup tab**

Move the current edit-page body into `setup/page.tsx`. Import paths gain one `../` level (now four `../` to reach `app/`):

```tsx
// src/app/admin/tournaments/[id]/setup/page.tsx
import { notFound } from "next/navigation";
import { TournamentForm } from "../../TournamentForm";
import { updateTournament } from "../../actions";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getGames } from "../../../../lib/db/queries/games";
import { getFormats } from "../../../../lib/db/queries/formats";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";

export const dynamic = "force-dynamic";

export default async function SetupTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [tournament, games, formats, players, teams] = await Promise.all([
    getTournamentById(Number(id)),
    getGames(), getFormats(), getPlayers(), getTeams(),
  ]);
  if (!tournament) notFound();
  return (
    <div>
      <h2>Setup</h2>
      <TournamentForm
        action={updateTournament.bind(null, tournament.id)}
        games={games} formats={formats} players={players} teams={teams}
        tournament={tournament}
      />
    </div>
  );
}
```

- [ ] **Step 4: Replace `[id]/page.tsx` with a redirect to setup**

```tsx
// src/app/admin/tournaments/[id]/page.tsx
import { redirect } from "next/navigation";

export default async function TournamentIndex({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/tournaments/${id}/setup`);
}
```

- [ ] **Step 5: Create the Live placeholder tab**

```tsx
// src/app/admin/tournaments/[id]/live/page.tsx
export default function LiveTab() {
  return (
    <div>
      <h2>Live</h2>
      <div className="adm-table-wrap">
        <div className="adm-empty">
          <p>Consolă live + comentarii play-by-play — vine în Sub-proiect D.</p>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Update the tournaments-list row links**

In `src/app/admin/tournaments/page.tsx`, change the "Înscrieri" link target from `/entries` to `/participants`:

```tsx
<Link href={`/admin/tournaments/${t.id}/participants`} className="adm-rowlink">Înscrieri</Link>
<Link href={`/admin/tournaments/${t.id}/bracket`} className="adm-rowlink">Bracket</Link>
```

(The name link `/admin/tournaments/${t.id}` still works — it now redirects to `setup`.)

- [ ] **Step 7: Append tab-nav styles to admin.css**

```css
/* --- Tournament workspace tabs --- */
.adm-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--adm-border, #2a2a32); margin: 18px 0 24px; flex-wrap: wrap; }
.adm-tab { padding: 9px 16px; font-size: 14px; font-weight: 600; color: var(--adm-muted, #9a9aa6); border-bottom: 2px solid transparent; text-decoration: none; }
.adm-tab:hover { color: var(--adm-fg, #ededf2); }
.adm-tab.is-active { color: var(--adm-fg, #ededf2); border-bottom-color: var(--adm-accent, #e8b923); }
.adm-tab-panel { min-height: 200px; }
```

(If those CSS variables already exist in `admin.css`, the fallbacks are harmless; match the existing variable names if they differ.)

- [ ] **Step 8: Verify build/typecheck of the shell**

Run: `node_modules/.bin/next build 2>&1 | tail -20`
Expected: build succeeds; routes `/admin/tournaments/[id]/{setup,live}` and layout compile. (If build is slow/heavy, instead run `node_modules/.bin/tsc --noEmit` and rely on live verification later.)

- [ ] **Step 9: Commit**

```bash
git add src/app/admin/tournaments/[id]/layout.tsx src/app/admin/tournaments/[id]/WorkspaceTabs.tsx src/app/admin/tournaments/[id]/setup/page.tsx src/app/admin/tournaments/[id]/live/page.tsx src/app/admin/tournaments/[id]/page.tsx src/app/admin/tournaments/page.tsx src/app/admin/admin.css
git commit -m "feat(workspace): tabbed shell (layout+tabs), setup+live tabs, redirect, link updates"
```

---

### Task 3: Participants tab (move entries + seeding drag-drop)

**Files:**
- Create: `src/app/admin/tournaments/[id]/participants/page.tsx`
- Create: `src/app/admin/tournaments/[id]/participants/actions.ts`
- Create: `src/app/admin/tournaments/[id]/participants/SeedingList.tsx`
- Move: `src/app/admin/tournaments/[id]/entries/EntryForm.tsx` → `participants/EntryForm.tsx`
- Delete: `src/app/admin/tournaments/[id]/entries/` (page.tsx, actions.ts, EntryForm.tsx) after move
- Modify: `src/app/admin/admin.css` (append seeding-list styles)

**Interfaces:**
- Consumes: `getEntriesForTournament` (returns rows with `id`, `displayName`, `seed`), `getTournamentById`, `getPlayers`, `getTeams`. `computeReseed` from `lib/tournament/workspace`. `requireAdmin`.
- Produces: `reseedEntries(tournamentId: number, orderedEntryIds: number[]): Promise<{ ok: true } | { error: string }>`; `addEntry`, `removeEntry` (moved verbatim, revalidate path updated to `/participants`).

- [ ] **Step 1: Create participants actions (move add/remove, add reseed)**

```ts
// src/app/admin/tournaments/[id]/participants/actions.ts
"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { tournamentEntries, tournaments } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";
import { computeReseed } from "../../../../lib/tournament/workspace";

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
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
  return { ok: true };
}

export async function removeEntry(entryId: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(tournamentEntries).where(eq(tournamentEntries.id, entryId));
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
}

export async function reseedEntries(
  tournamentId: number,
  orderedEntryIds: number[],
): Promise<{ ok: true } | { error: string }> {
  await requireAdmin();
  const rows = await db
    .select({ id: tournamentEntries.id })
    .from(tournamentEntries)
    .where(eq(tournamentEntries.tournamentId, tournamentId));
  const valid = new Set(rows.map((r) => r.id));
  if (orderedEntryIds.length !== valid.size || orderedEntryIds.some((id) => !valid.has(id))) {
    return { error: "Listă de seeding invalidă." };
  }
  const updates = computeReseed(orderedEntryIds);
  await db.transaction(async (tx) => {
    for (const u of updates) {
      await tx.update(tournamentEntries).set({ seed: u.seed }).where(eq(tournamentEntries.id, u.entryId));
    }
  });
  revalidatePath(`/admin/tournaments/${tournamentId}/participants`);
  return { ok: true };
}
```

- [ ] **Step 2: Move EntryForm**

Run: `git mv src/app/admin/tournaments/[id]/entries/EntryForm.tsx src/app/admin/tournaments/[id]/participants/EntryForm.tsx`
Then in the moved file, update the action import from `./actions` (it already imports `addEntry` from `./actions`; the new `./actions` provides it — verify the import line still reads `from "./actions"`). No other change.

- [ ] **Step 3: Create the SeedingList client island**

```tsx
// src/app/admin/tournaments/[id]/participants/SeedingList.tsx
"use client";
import { useState, useTransition } from "react";
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reseedEntries } from "./actions";

export type SeedRow = { id: number; name: string };

function Row({ row, seed }: { row: SeedRow; seed: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: row.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="adm-seed-row"
      {...attributes}
      {...listeners}
    >
      <span className="adm-seed-handle" aria-hidden>⠿</span>
      <span className="adm-seed-num">{seed}</span>
      <span className="adm-seed-name">{row.name}</span>
    </li>
  );
}

export function SeedingList({
  tournamentId, initial,
}: {
  tournamentId: number;
  initial: SeedRow[];
}) {
  const [rows, setRows] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = rows.findIndex((r) => r.id === active.id);
    const newIndex = rows.findIndex((r) => r.id === over.id);
    const prev = rows;
    const next = arrayMove(rows, oldIndex, newIndex);
    setRows(next);
    setErr(null);
    startTransition(async () => {
      const res = await reseedEntries(tournamentId, next.map((r) => r.id));
      if ("error" in res) {
        setRows(prev);
        setErr(res.error);
      }
    });
  }

  return (
    <div>
      <p className="adm-seed-hint">Trage participanții pentru a seta seeding-ul.{pending && " Salvez…"}</p>
      {err && <div className="adm-msg adm-msg-err">{err}</div>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
          <ul className="adm-seed-list">
            {rows.map((row, i) => (
              <Row key={row.id} row={row} seed={i + 1} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}
```

- [ ] **Step 4: Create the participants page**

```tsx
// src/app/admin/tournaments/[id]/participants/page.tsx
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getPlayers } from "../../../../lib/db/queries/players";
import { getTeams } from "../../../../lib/db/queries/teams";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { DeleteButton } from "../../../ui";
import { removeEntry } from "./actions";
import { EntryForm } from "./EntryForm";
import { SeedingList } from "./SeedingList";

export const dynamic = "force-dynamic";

const MODE_LABELS: Record<string, string> = { team: "Echipe", solo: "Solo" };

export default async function ParticipantsTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, players, teams, matches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    getPlayers(), getTeams(),
    getMatchesForTournament(tournamentId),
  ]);
  const seedRows = entries.map((e) => ({ id: e.id, name: e.displayName }));

  return (
    <div>
      <h2>Participanți · <span className={`adm-badge ${t.mode === "team" ? "is-team" : "is-solo"}`}>{MODE_LABELS[t.mode] ?? t.mode}</span></h2>

      {matches.length > 0 && (
        <div className="adm-msg adm-msg-warn">
          Bracket-ul e deja generat. Reordonarea seeding-ului are efect doar după regenerare (tab Bracket).
        </div>
      )}

      <h3>Seeding ({entries.length})</h3>
      {entries.length === 0 ? (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <div className="adm-empty"><p>Niciun participant înscris încă.</p></div>
        </div>
      ) : (
        <div className="adm-table-wrap" style={{ marginBottom: 28 }}>
          <SeedingList tournamentId={tournamentId} initial={seedRows} />
          <table className="adm-table" style={{ marginTop: 16 }}>
            <thead><tr><th>{t.mode === "team" ? "Echipă" : "Jucător"}</th><th className="col-actions"></th></tr></thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.displayName}</td>
                  <td className="col-actions">
                    <DeleteButton action={removeEntry.bind(null, entry.id, tournamentId)} label="Elimină" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EntryForm tournamentId={tournamentId} mode={t.mode} players={players} teams={teams} />
    </div>
  );
}
```

- [ ] **Step 5: Delete the old entries directory**

Run: `git rm src/app/admin/tournaments/[id]/entries/page.tsx src/app/admin/tournaments/[id]/entries/actions.ts`
(EntryForm.tsx was already moved via `git mv`. Confirm `entries/` is now empty/removed.)

- [ ] **Step 6: Append seeding styles to admin.css**

```css
/* --- Seeding drag-drop --- */
.adm-seed-hint { font-size: 13px; color: var(--adm-muted, #9a9aa6); margin: 0 0 10px; }
.adm-seed-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.adm-seed-row { display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: var(--adm-card, #1a1a20); border: 1px solid var(--adm-border, #2a2a32); border-radius: 8px; cursor: grab; user-select: none; }
.adm-seed-row:active { cursor: grabbing; }
.adm-seed-handle { color: var(--adm-muted, #6a6a76); font-size: 16px; }
.adm-seed-num { min-width: 22px; font-weight: 700; color: var(--adm-accent, #e8b923); }
.adm-seed-name { font-weight: 600; }
.adm-msg-warn { background: rgba(232,185,35,0.12); border: 1px solid rgba(232,185,35,0.4); color: #e8b923; padding: 10px 14px; border-radius: 8px; margin-bottom: 18px; }
```

(Match existing `--adm-*` variable names if they differ in `admin.css`.)

- [ ] **Step 7: Run the helper tests (ensure nothing regressed)**

Run: `node_modules/.bin/vitest run`
Expected: PASS (workspace + existing single-elim suites).

- [ ] **Step 8: Commit**

```bash
git add -A src/app/admin/tournaments/[id]/participants src/app/admin/tournaments/[id]/entries src/app/admin/admin.css
git commit -m "feat(workspace): participants tab with @dnd-kit seeding drag-drop"
```

---

### Task 4: Bracket polish

**Files:**
- Create: `src/app/admin/tournaments/[id]/bracket/BracketView.tsx`
- Modify: `src/app/admin/tournaments/[id]/bracket/page.tsx` (use BracketView, drop the back link/dup header now in layout, add champion banner)
- Modify: `src/app/admin/admin.css` (append/adjust bracket polish + champion banner)

**Interfaces:**
- Consumes: `MatchView` from `lib/db/queries/matches`; `MatchScoreForm` (existing); `deriveStandings` from `lib/tournament/workspace`.
- Produces: `<BracketView matches={MatchView[]} shape={"tree" | "table"} tournamentId={number} />`.

- [ ] **Step 1: Create BracketView (tree, with table stub)**

```tsx
// src/app/admin/tournaments/[id]/bracket/BracketView.tsx
import type { MatchView } from "../../../../lib/db/queries/matches";
import { MatchScoreForm } from "./MatchScoreForm";

function MatchCard({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
  const p1 = m.participants.find((p) => p.slot === 1);
  const p2 = m.participants.find((p) => p.slot === 2);
  const ready = !!p1?.entryId && !!p2?.entryId && m.status !== "done";
  const cls = `adm-match${m.status === "live" ? " is-live" : ""}${m.bracket === "final" ? " is-final" : ""}`;
  const row = (p: MatchView["participants"][number] | undefined) => (
    <div className={`adm-match-row${p?.isWinner ? " is-win" : ""}`}>
      <span className={`nm${p?.entryId ? "" : " tbd"}`}>{p?.name ?? (p?.entryId === null ? "—" : "TBD")}</span>
      <span className="sc">{p?.score ?? "–"}</span>
    </div>
  );
  return (
    <div className={cls}>
      {row(p1)}
      {row(p2)}
      {ready && <MatchScoreForm matchId={m.id} tournamentId={tournamentId} />}
      {m.status === "done" && <div className="adm-match-done">Final</div>}
    </div>
  );
}

export function BracketView({
  matches, shape, tournamentId,
}: {
  matches: MatchView[];
  shape: "tree" | "table";
  tournamentId: number;
}) {
  if (shape === "table") {
    return (
      <div className="adm-table-wrap">
        <div className="adm-empty"><p>Vizualizarea tabel pentru acest format vine în Sub-proiect B.</p></div>
      </div>
    );
  }
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const byRound = rounds.map((r) => ({
    round: r,
    label: matches.find((m) => m.round === r)?.roundLabel ?? `Runda ${r}`,
    matches: matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position),
  }));
  return (
    <div className="adm-bracket">
      {byRound.map((col) => (
        <div key={col.round} className="adm-bracket-col">
          <h3>{col.label}</h3>
          {col.matches.map((m) => (
            <MatchCard key={m.id} m={m} tournamentId={tournamentId} />
          ))}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Rewrite bracket/page.tsx to use BracketView + champion banner (header now in layout)**

```tsx
// src/app/admin/tournaments/[id]/bracket/page.tsx
import { notFound } from "next/navigation";
import { getTournamentById, getEntriesForTournament } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { isEngineImplemented, getEngineShape } from "../../../../lib/tournament/engine";
import { getFormatById } from "../../../../lib/db/queries/formats";
import { deriveStandings } from "../../../../lib/tournament/workspace";
import { generateBracketAction } from "./actions";
import { BracketView } from "./BracketView";

export const dynamic = "force-dynamic";

export default async function BracketTab({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [entries, fmt, allMatches] = await Promise.all([
    getEntriesForTournament(tournamentId),
    t.formatId ? getFormatById(t.formatId) : Promise.resolve(undefined),
    getMatchesForTournament(tournamentId),
  ]);

  const supported = fmt ? isEngineImplemented(fmt.kind) : false;
  const shape = fmt && supported ? getEngineShape(fmt.kind) : "tree";
  const champion = deriveStandings(allMatches).champion;

  return (
    <div>
      <div className="adm-page-head">
        <div><h2>Bracket</h2><p>format: {fmt?.name ?? "—"}</p></div>
        {allMatches.length > 0 && (
          <form action={generateBracketAction.bind(null, tournamentId)}>
            <button type="submit" className="adm-btn adm-btn-ghost">Regenerează</button>
          </form>
        )}
      </div>

      {sp.error && <div className="adm-msg adm-msg-err">{sp.error}</div>}
      {champion && <div className="adm-champion">🏆 Campion: <strong>{champion}</strong></div>}

      {allMatches.length === 0 ? (
        <div className="adm-table-wrap">
          <div className="adm-empty">
            {!fmt ? (
              <p>Setează un format la turneu (tab Setup) înainte de a genera bracket-ul.</p>
            ) : !supported ? (
              <p>Formatul „{fmt.name}" ({fmt.kind}) nu e încă suportat de generator.</p>
            ) : entries.length < 2 ? (
              <p>Înscrie cel puțin 2 participanți (sunt {entries.length}).</p>
            ) : (
              <>
                <p>Bracket negenerat. {entries.length} participanți gata.</p>
                <form action={generateBracketAction.bind(null, tournamentId)}>
                  <button type="submit" className="adm-btn adm-btn-primary">Generează bracket</button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <BracketView matches={allMatches} shape={shape} tournamentId={tournamentId} />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Ensure `getEngineShape` exists in the engine registry**

Check `src/app/lib/tournament/engine/index.ts` for a shape accessor. If absent, add:

```ts
// in src/app/lib/tournament/engine/index.ts — add export
export function getEngineShape(kind: string): "tree" | "table" {
  try {
    return getEngine(kind).shape;
  } catch {
    return "tree";
  }
}
```

(If the registry already exposes the engine's `shape`, reuse that and skip this step. `getEngine` and `isEngineImplemented` already exist — used by the current bracket page.)

- [ ] **Step 4: Append bracket-polish + champion styles to admin.css**

```css
/* --- Bracket champion banner --- */
.adm-champion { background: linear-gradient(90deg, rgba(232,185,35,0.18), transparent); border: 1px solid rgba(232,185,35,0.45); border-radius: 10px; padding: 12px 18px; font-size: 16px; margin: 0 0 20px; }
```

(The `.adm-bracket`, `.adm-match*` classes already exist from Sub-project A — keep them; add this banner rule only.)

- [ ] **Step 5: Run helper tests + build the bracket route**

Run: `node_modules/.bin/vitest run && node_modules/.bin/tsc --noEmit 2>&1 | tail -20`
Expected: tests PASS; no type errors in the touched files. (`getEngineShape` resolves; `BracketView` props typecheck.)

- [ ] **Step 6: Commit**

```bash
git add src/app/admin/tournaments/[id]/bracket/BracketView.tsx src/app/admin/tournaments/[id]/bracket/page.tsx src/app/admin/admin.css src/app/lib/tournament/engine/index.ts
git commit -m "feat(workspace): extract BracketView (tree+table stub), champion banner, header via layout"
```

---

### Task 5: Results tab

**Files:**
- Create: `src/app/admin/tournaments/[id]/results/page.tsx`
- Modify: `src/app/admin/admin.css` (append results-table styles if needed)

**Interfaces:**
- Consumes: `getMatchesForTournament`, `getTournamentById`, `deriveStandings`.

- [ ] **Step 1: Create the results page**

```tsx
// src/app/admin/tournaments/[id]/results/page.tsx
import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { deriveStandings } from "../../../../lib/tournament/workspace";

export const dynamic = "force-dynamic";

export default async function ResultsTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const matches = await getMatchesForTournament(tournamentId);
  const { champion, rounds } = deriveStandings(matches);

  if (rounds.length === 0) {
    return (
      <div>
        <h2>Rezultate</h2>
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun rezultat încă. Generează bracket-ul în tab-ul Bracket.</p></div></div>
      </div>
    );
  }

  return (
    <div>
      <h2>Rezultate</h2>
      {champion && <div className="adm-champion">🏆 Campion: <strong>{champion}</strong></div>}
      {rounds.map((r) => (
        <div key={r.round} style={{ marginBottom: 24 }}>
          <h3>{r.label}</h3>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Meci</th><th className="num">Scor</th><th>Câștigător</th></tr></thead>
              <tbody>
                {r.matches.map((mt, i) => (
                  <tr key={i}>
                    <td>{mt.p1 ?? "—"} vs {mt.p2 ?? "—"}</td>
                    <td className="num">{mt.score1 ?? "–"} : {mt.score2 ?? "–"}</td>
                    <td>{mt.winner ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Build/typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | tail -20`
Expected: no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/tournaments/[id]/results/page.tsx src/app/admin/admin.css
git commit -m "feat(workspace): read-only results tab (deriveStandings)"
```

---

### Task 6: Live verification + final commit

**Files:** none (verification) — fixes land in the relevant task's files if issues surface.

- [ ] **Step 1: Start a fresh dev server**

Run `pnpm dev` fresh (kill any stale instance first — Turbopack server-action staleness).

- [ ] **Step 2: Verify the workspace end-to-end** (Tournament 26 = Aurochs League, single_elim, 4 entries, semifinal played)

Log in `/autentificare` (`calugareanusandu@gmail.com`), then check:
- `/admin/tournaments/26` redirects to `…/setup`; tabs render; active tab highlights; deep-link `…/bracket` works.
- Participants tab: drag a row → order persists after reload (seed renumbered). Stale-bracket banner shows (bracket exists).
- Bracket tab: enter a score on the ready final → winner auto-advances; champion banner appears.
- Results tab: champion + per-round table render.
- Live tab: placeholder copy shows.

Capture a screenshot of the bracket + results tabs as proof.

- [ ] **Step 3: If any issue — diagnose via source, fix in the owning task's files, re-verify.**

- [ ] **Step 4: Final summary commit (only if uncommitted polish remains)**

```bash
git add -A && git commit -m "chore(workspace): final polish after live verification" || echo "nothing to commit"
```

---

## Self-Review

**Spec coverage:**
- §3 nested tabs → Task 2 (layout/tabs/segments). ✓
- §4.1 Setup → Task 2 Step 3. ✓
- §4.2 Participants + seeding + stale banner → Task 3. ✓
- §4.3 Bracket polish + shape branch + champion → Task 4. ✓
- §4.4 Live placeholder → Task 2 Step 5. ✓
- §4.5 Results → Task 5. ✓
- §5 reseedEntries + reuse queries → Task 3 Step 1. ✓
- §6 @dnd-kit deps → Task 1 Step 5. ✓
- §7 styling → Tasks 2/3/4/5 CSS steps. ✓
- §9 TDD helpers → Task 1. ✓
- §10 migration (move edit→setup, entries→participants, link updates) → Tasks 2–3. ✓

**Placeholder scan:** No TBD/TODO; the `table` shape renders an explicit "vine în Sub-proiect B" stub (intentional, in-scope per spec §2). ✓

**Type consistency:** `MatchView` fields match `queries/matches.ts`. `computeReseed`/`deriveStandings`/`Standings`/`StandingMatch` signatures identical across Task 1 (def) and Tasks 2/4/5 (use). `reseedEntries` return `{ ok: true } | { error: string }` matches `SeedingList` consumer (`"error" in res`). `getEngineShape` returns `"tree" | "table"` matching `BracketView` prop. ✓
