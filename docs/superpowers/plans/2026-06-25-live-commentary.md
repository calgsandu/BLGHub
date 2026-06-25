# Live + Commentary + Public Polling (Sub-project D) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin runs a tournament live (mark matches live, set stream URL, post per-match play-by-play commentary); public `/live` and `/bracket` read live DB data and refresh by ~5s polling.

**Architecture:** New `commentary` table (migration 0002). Pure helpers in `lib/tournament/live.ts` (TDD). DB reads in `lib/db/queries/live.ts`. Admin lives in the workspace `Live` tab (server page + client card + Server Actions). Public pages add a `<Poller/>` client that calls `router.refresh()` every 5s; the `force-dynamic` server components re-read the DB.

**Tech Stack:** Next.js 16.2.6 (app router, Turbopack), React 19, Drizzle + Neon (neon-http), vitest.

## Global Constraints

- Package manager: corepack **pnpm 11.5.0**. Non-TTY: `node_modules/.bin/<tool>` (vitest, next, tsc, drizzle-kit, tsx).
- This Next.js has breaking changes vs training data — read `node_modules/next/dist/docs/` before Next-specific code (AGENTS.md).
- No `route.ts` under `/admin`. **Every admin Server Action begins with `await requireAdmin()`.**
- **neon-http has NO interactive transactions** — sequential `await db.*` only, never `db.transaction()`.
- DB-reading routes are `force-dynamic`.
- Romanian UI copy; reuse existing public CSS classes (`ls-wrap`, `ls-section`, `bracket-full`, `bk-match`, `stream-pick`, …) and admin `adm-*` classes.
- Migrations: edit `schema.ts` → `node_modules/.bin/drizzle-kit generate` → apply with `node_modules/.bin/drizzle-kit migrate` (config loads `.env.local`).

---

### Task 1: commentary schema + migration + pure helpers

**Files:**
- Modify: `src/app/lib/db/schema.ts` (add enum + table + type)
- Create: `src/app/lib/tournament/live.ts`
- Test: `src/app/lib/tournament/live.test.ts`
- Generate: `drizzle/0002_*.sql` (do NOT apply yet — applied in Task 6)

**Interfaces:**
- Produces:
  - `commentaryKind`, `commentary`, `type Commentary` (schema).
  - `youtubeIdFromUrl(url: string | null): string | null`
  - `liveStageLabel(roundLabel: string | null, bracket: string): "semis" | "final"`
  - `type PublicBracketRow = { tournamentId: number; game: string; title: string; format: string; round: number; roundLabel: string | null; position: number; status: "pending" | "live" | "done"; slot: number | null; name: string | null; score: number | null }`
  - `type PublicMatch = { a: string; b: string; sa: number | string; sb: number | string; live?: boolean; done?: boolean }`
  - `type PublicBracketBundle = { tournamentId: number; game: string; title: string; format: string; rounds: { label: string; matches: PublicMatch[] }[] }`
  - `groupPublicBracket(rows: PublicBracketRow[]): PublicBracketBundle[]`

- [ ] **Step 1: Add the commentary table to schema.ts**

Append after the `matchParticipants` table block:

```ts
export const commentaryKind = pgEnum("commentary_kind", ["info", "score", "highlight"]);

export const commentary = pgTable("commentary", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  kind: commentaryKind("kind").notNull().default("info"),
  author: text("author"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type Commentary = typeof commentary.$inferSelect;
```

- [ ] **Step 2: Write the failing test**

```ts
// src/app/lib/tournament/live.test.ts
import { describe, it, expect } from "vitest";
import { youtubeIdFromUrl, liveStageLabel, groupPublicBracket, type PublicBracketRow } from "./live";

describe("youtubeIdFromUrl", () => {
  it("parses watch?v=", () => {
    expect(youtubeIdFromUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("parses youtu.be/", () => {
    expect(youtubeIdFromUrl("https://youtu.be/jfKfPfyJRdk")).toBe("jfKfPfyJRdk");
  });
  it("parses /embed/", () => {
    expect(youtubeIdFromUrl("https://www.youtube-nocookie.com/embed/5qap5aO4i9A")).toBe("5qap5aO4i9A");
  });
  it("returns null for non-YouTube or empty", () => {
    expect(youtubeIdFromUrl("https://twitch.tv/foo")).toBeNull();
    expect(youtubeIdFromUrl("")).toBeNull();
    expect(youtubeIdFromUrl(null)).toBeNull();
  });
});

describe("liveStageLabel", () => {
  it("final for final bracket", () => {
    expect(liveStageLabel("Runda 2", "final")).toBe("final");
  });
  it("final when label contains Final", () => {
    expect(liveStageLabel("Finală", "winners")).toBe("final");
  });
  it("semis otherwise", () => {
    expect(liveStageLabel("Semifinale", "winners")).toBe("semis");
    expect(liveStageLabel(null, "winners")).toBe("semis");
  });
});

describe("groupPublicBracket", () => {
  const rows: PublicBracketRow[] = [
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 1, roundLabel: "Semifinale", position: 0, status: "done", slot: 1, name: "A", score: 2 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 1, roundLabel: "Semifinale", position: 0, status: "done", slot: 2, name: "B", score: 1 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 2, roundLabel: "Finală", position: 0, status: "live", slot: 1, name: "A", score: 0 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 2, roundLabel: "Finală", position: 0, status: "live", slot: 2, name: null, score: null },
  ];
  it("groups rows into one bundle with ordered rounds", () => {
    const out = groupPublicBracket(rows);
    expect(out).toHaveLength(1);
    expect(out[0].tournamentId).toBe(5);
    expect(out[0].rounds.map((r) => r.label)).toEqual(["Semifinale", "Finală"]);
  });
  it("builds match a/b/sa/sb and flags", () => {
    const fin = groupPublicBracket(rows)[0].rounds[1].matches[0];
    expect(fin).toEqual({ a: "A", b: "TBD", sa: "—", sb: "—", live: true, done: false });
    const semi = groupPublicBracket(rows)[0].rounds[0].matches[0];
    expect(semi).toEqual({ a: "A", b: "B", sa: 2, sb: 1, live: false, done: true });
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/live.test.ts`
Expected: FAIL — module `./live` not found.

- [ ] **Step 4: Implement live.ts**

```ts
// src/app/lib/tournament/live.ts
export function youtubeIdFromUrl(url: string | null): string | null {
  if (!url) return null;
  const patterns = [
    /[?&]v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /\/embed\/([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

export function liveStageLabel(roundLabel: string | null, bracket: string): "semis" | "final" {
  if (bracket === "final") return "final";
  if (roundLabel && /final/i.test(roundLabel)) return "final";
  return "semis";
}

export type PublicBracketRow = {
  tournamentId: number;
  game: string;
  title: string;
  format: string;
  round: number;
  roundLabel: string | null;
  position: number;
  status: "pending" | "live" | "done";
  slot: number | null;
  name: string | null;
  score: number | null;
};
export type PublicMatch = { a: string; b: string; sa: number | string; sb: number | string; live?: boolean; done?: boolean };
export type PublicBracketBundle = {
  tournamentId: number;
  game: string;
  title: string;
  format: string;
  rounds: { label: string; matches: PublicMatch[] }[];
};

export function groupPublicBracket(rows: PublicBracketRow[]): PublicBracketBundle[] {
  const byTournament = new Map<number, PublicBracketRow[]>();
  for (const r of rows) {
    const arr = byTournament.get(r.tournamentId) ?? [];
    arr.push(r);
    byTournament.set(r.tournamentId, arr);
  }

  const bundles: PublicBracketBundle[] = [];
  for (const [tournamentId, trows] of byTournament) {
    const head = trows[0];
    const roundNums = [...new Set(trows.map((r) => r.round))].sort((a, b) => a - b);
    const rounds = roundNums.map((round) => {
      const rr = trows.filter((r) => r.round === round);
      const positions = [...new Set(rr.map((r) => r.position))].sort((a, b) => a - b);
      const matches = positions.map((pos): PublicMatch => {
        const mr = rr.filter((r) => r.position === pos);
        const p1 = mr.find((r) => r.slot === 1);
        const p2 = mr.find((r) => r.slot === 2);
        const status = mr[0]?.status ?? "pending";
        const done = status === "done";
        const hasScore = (p: typeof p1) => done && p?.score != null;
        return {
          a: p1?.name ?? "TBD",
          b: p2?.name ?? "TBD",
          sa: hasScore(p1) ? (p1!.score as number) : "—",
          sb: hasScore(p2) ? (p2!.score as number) : "—",
          live: status === "live",
          done,
        };
      });
      return { label: rr[0]?.roundLabel ?? `Runda ${round}`, matches };
    });
    bundles.push({ tournamentId, game: head.game, title: head.title, format: head.format, rounds });
  }
  return bundles;
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/live.test.ts`
Expected: PASS (all groups). Note: the `done`/`live` match test expects `sa/sb` `"—"` when not done; adjust if a done match should still show scores — done matches DO show scores (see `hasScore`). The "done" semi row asserts `sa:2, sb:1` (done) and the "live" final asserts `"—"` — matches the implementation.

- [ ] **Step 6: Generate the migration (do not apply yet)**

Run: `node_modules/.bin/drizzle-kit generate`
Expected: new `drizzle/0002_*.sql` creating `commentary_kind` enum + `commentary` table. Confirm the file exists; do not run `migrate` here (Task 6 applies it after the code is ready).

- [ ] **Step 7: Commit**

```bash
git add src/app/lib/db/schema.ts src/app/lib/tournament/live.ts src/app/lib/tournament/live.test.ts drizzle/
git commit -m "feat(live): commentary schema + pure helpers (youtubeIdFromUrl, liveStageLabel, groupPublicBracket)"
```

---

### Task 2: DB queries (live.ts)

**Files:**
- Create: `src/app/lib/db/queries/live.ts`

**Interfaces:**
- Consumes: `db`, schema tables, `groupPublicBracket` + `PublicBracketRow` from `lib/tournament/live`.
- Produces:
  - `type LiveMatchView = { matchId: number; tournamentId: number; game: string; a: string; b: string; sa: number; sb: number; roundLabel: string | null; bracket: string; streamUrl: string | null }`
  - `getLiveMatches(): Promise<LiveMatchView[]>`
  - `getCommentaryForMatch(matchId: number): Promise<Commentary[]>`
  - `getCommentaryForTournament(tournamentId: number): Promise<Record<number, Commentary[]>>`
  - `getPublicBrackets(): Promise<PublicBracketBundle[]>`

- [ ] **Step 1: Write the queries**

```ts
// src/app/lib/db/queries/live.ts
import { eq, desc, asc, ne, inArray } from "drizzle-orm";
import { db } from "../index";
import {
  matches, matchParticipants, tournaments, tournamentEntries, tournamentFormats,
  games, players, teams, commentary, type Commentary,
} from "../schema";
import { groupPublicBracket, type PublicBracketRow, type PublicBracketBundle } from "../../tournament/live";

export type LiveMatchView = {
  matchId: number;
  tournamentId: number;
  game: string;
  a: string;
  b: string;
  sa: number;
  sb: number;
  roundLabel: string | null;
  bracket: string;
  streamUrl: string | null;
};

export async function getLiveMatches(): Promise<LiveMatchView[]> {
  const rows = await db
    .select({
      matchId: matches.id,
      tournamentId: matches.tournamentId,
      roundLabel: matches.roundLabel,
      bracket: matches.bracket,
      streamUrl: matches.streamUrl,
      game: games.slug,
      slot: matchParticipants.slot,
      score: matchParticipants.score,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(matches.status, "live"))
    .orderBy(desc(matches.id), asc(matchParticipants.slot));

  const byId = new Map<number, LiveMatchView>();
  for (const r of rows) {
    let m = byId.get(r.matchId);
    if (!m) {
      m = {
        matchId: r.matchId, tournamentId: r.tournamentId, game: r.game,
        a: "TBD", b: "TBD", sa: 0, sb: 0,
        roundLabel: r.roundLabel, bracket: r.bracket, streamUrl: r.streamUrl,
      };
      byId.set(r.matchId, m);
    }
    const name = r.playerName ?? r.teamName ?? "TBD";
    if (r.slot === 1) { m.a = name; m.sa = r.score ?? 0; }
    if (r.slot === 2) { m.b = name; m.sb = r.score ?? 0; }
  }
  return [...byId.values()];
}

export async function getCommentaryForMatch(matchId: number): Promise<Commentary[]> {
  return db.select().from(commentary).where(eq(commentary.matchId, matchId)).orderBy(desc(commentary.createdAt), desc(commentary.id));
}

export async function getCommentaryForTournament(tournamentId: number): Promise<Record<number, Commentary[]>> {
  const matchRows = await db.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, tournamentId));
  const ids = matchRows.map((m) => m.id);
  const out: Record<number, Commentary[]> = {};
  if (ids.length === 0) return out;
  const rows = await db.select().from(commentary).where(inArray(commentary.matchId, ids)).orderBy(desc(commentary.createdAt), desc(commentary.id));
  for (const c of rows) {
    (out[c.matchId] ??= []).push(c);
  }
  return out;
}

export async function getPublicBrackets(): Promise<PublicBracketBundle[]> {
  const rows = await db
    .select({
      tournamentId: matches.tournamentId,
      game: games.slug,
      title: tournaments.name,
      format: tournamentFormats.name,
      round: matches.round,
      roundLabel: matches.roundLabel,
      position: matches.position,
      sortOrder: matches.sortOrder,
      status: matches.status,
      slot: matchParticipants.slot,
      score: matchParticipants.score,
      playerName: players.name,
      teamName: teams.name,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .leftJoin(tournamentFormats, eq(tournaments.formatId, tournamentFormats.id))
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .leftJoin(tournamentEntries, eq(matchParticipants.entryId, tournamentEntries.id))
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(ne(tournaments.status, "past"))
    .orderBy(asc(matches.tournamentId), asc(matches.sortOrder));

  const mapped: PublicBracketRow[] = rows.map((r) => ({
    tournamentId: r.tournamentId,
    game: r.game,
    title: r.title,
    format: r.format ?? "",
    round: r.round,
    roundLabel: r.roundLabel,
    position: r.position,
    status: r.status,
    slot: r.slot,
    name: r.playerName ?? r.teamName ?? null,
    score: r.score,
  }));
  return groupPublicBracket(mapped);
}
```

- [ ] **Step 2: Typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: no errors in `queries/live.ts` (column names match schema; `inArray`/`ne` imported).

- [ ] **Step 3: Commit**

```bash
git add src/app/lib/db/queries/live.ts
git commit -m "feat(live): DB queries (getLiveMatches, getCommentary*, getPublicBrackets)"
```

---

### Task 3: Poller + admin Live tab

**Files:**
- Create: `src/app/components/Poller.tsx`
- Create: `src/app/admin/tournaments/[id]/live/actions.ts`
- Create: `src/app/admin/tournaments/[id]/live/MatchLiveCard.tsx`
- Modify (replace): `src/app/admin/tournaments/[id]/live/page.tsx`
- Modify: `src/app/admin/admin.css` (append live-tab styles)

**Interfaces:**
- Consumes: `getMatchesForTournament` (`MatchView`), `getCommentaryForTournament`, `youtubeIdFromUrl`, `requireAdmin`, `Commentary`.
- Produces: `setMatchLive`, `setMatchStream`, `addCommentary`, `deleteCommentary` actions; `<Poller intervalMs?={number} />`.

- [ ] **Step 1: Create the Poller**

```tsx
// src/app/components/Poller.tsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function Poller({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
```

- [ ] **Step 2: Create the admin Live actions**

```ts
// src/app/admin/tournaments/[id]/live/actions.ts
"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "../../../../lib/db/index";
import { matches, commentary } from "../../../../lib/db/schema";
import { requireAdmin } from "../../../../lib/auth/session";
import { parseRequired, type ActionState } from "../../../../lib/admin/validation";

function rp(tournamentId: number) {
  revalidatePath(`/admin/tournaments/${tournamentId}/live`);
}

export async function setMatchLive(matchId: number, tournamentId: number, live: boolean): Promise<void> {
  await requireAdmin();
  const [m] = await db.select({ status: matches.status }).from(matches).where(eq(matches.id, matchId));
  if (!m || m.status === "done") return;
  await db.update(matches).set({ status: live ? "live" : "pending" }).where(eq(matches.id, matchId));
  rp(tournamentId);
}

export async function setMatchStream(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const url = (fd.get("streamUrl") as string | null)?.trim() ?? "";
  await db.update(matches).set({ streamUrl: url || null }).where(eq(matches.id, matchId));
  rp(tournamentId);
  return { ok: true };
}

export async function addCommentary(matchId: number, tournamentId: number, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const body = parseRequired(fd, "body");
  if (!body) return { error: "Scrie un comentariu." };
  const kind = (parseRequired(fd, "kind") || "info") as "info" | "score" | "highlight";
  await db.insert(commentary).values({ matchId, body, kind, author: "Admin" });
  rp(tournamentId);
  return { ok: true };
}

export async function deleteCommentary(id: number, tournamentId: number): Promise<void> {
  await requireAdmin();
  await db.delete(commentary).where(eq(commentary.id, id));
  rp(tournamentId);
}
```

- [ ] **Step 3: Create the MatchLiveCard (client)**

```tsx
// src/app/admin/tournaments/[id]/live/MatchLiveCard.tsx
"use client";
import { useActionState } from "react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import type { Commentary } from "../../../../lib/db/schema";
import { youtubeIdFromUrl } from "../../../../lib/tournament/live";
import { SubmitButton, ErrorMsg } from "../../../ui";
import { setMatchLive, setMatchStream, addCommentary, deleteCommentary } from "./actions";

export function MatchLiveCard({
  m, tournamentId, comments,
}: {
  m: MatchView;
  tournamentId: number;
  comments: Commentary[];
}) {
  const p1 = m.participants.find((p) => p.slot === 1);
  const p2 = m.participants.find((p) => p.slot === 2);
  const [streamState, streamAction] = useActionState(setMatchStream.bind(null, m.id, tournamentId), {});
  const [cmtState, cmtAction] = useActionState(addCommentary.bind(null, m.id, tournamentId), {});
  const isDone = m.status === "done";
  const isLive = m.status === "live";
  const ytId = youtubeIdFromUrl(m.streamUrl);

  return (
    <div className={`adm-live-card${isLive ? " is-live" : ""}`}>
      <div className="adm-live-head">
        <div className="adm-live-teams">
          <span>{p1?.name ?? "TBD"} <b>{p1?.score ?? "–"}</b></span>
          <span className="vs">vs</span>
          <span><b>{p2?.score ?? "–"}</b> {p2?.name ?? "TBD"}</span>
        </div>
        <span className={`adm-badge ${isLive ? "is-open" : isDone ? "is-past" : "is-tag"}`}>
          {isLive ? "LIVE" : isDone ? "Terminat" : "În așteptare"}
        </span>
      </div>

      {!isDone && (
        <form action={setMatchLive.bind(null, m.id, tournamentId, !isLive)}>
          <button type="submit" className={`adm-btn adm-btn-sm ${isLive ? "adm-btn-ghost" : "adm-btn-primary"}`}>
            {isLive ? "Oprește live" : "Marchează live"}
          </button>
        </form>
      )}

      <form action={streamAction} className="adm-live-stream">
        <input name="streamUrl" defaultValue={m.streamUrl ?? ""} placeholder="https://youtube.com/watch?v=…" className="adm-input" />
        <SubmitButton>Salvează stream</SubmitButton>
        {ytId && <span className="adm-hint">YouTube ✓</span>}
        <ErrorMsg state={streamState} />
      </form>

      <div className="adm-live-cmt">
        <form action={cmtAction} className="adm-cmt-form">
          <textarea name="body" rows={2} placeholder="Play-by-play…" className="adm-input" />
          <select name="kind" className="adm-input adm-input-sm" defaultValue="info">
            <option value="info">Info</option>
            <option value="score">Scor</option>
            <option value="highlight">Highlight</option>
          </select>
          <SubmitButton>Adaugă</SubmitButton>
        </form>
        <ErrorMsg state={cmtState} />
        <ul className="adm-cmt-list">
          {comments.map((c) => (
            <li key={c.id} className={`adm-cmt-item kind-${c.kind}`}>
              <span className="adm-cmt-body">{c.body}</span>
              <form action={deleteCommentary.bind(null, c.id, tournamentId)}>
                <button type="submit" className="adm-cmt-del" aria-label="Șterge">×</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Replace the Live tab page**

```tsx
// src/app/admin/tournaments/[id]/live/page.tsx
import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getMatchesForTournament } from "../../../../lib/db/queries/matches";
import { getCommentaryForTournament } from "../../../../lib/db/queries/live";
import { MatchLiveCard } from "./MatchLiveCard";

export const dynamic = "force-dynamic";

export default async function LiveTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tournamentId = Number(id);
  const t = await getTournamentById(tournamentId);
  if (!t) notFound();

  const [allMatches, commentsByMatch] = await Promise.all([
    getMatchesForTournament(tournamentId),
    getCommentaryForTournament(tournamentId),
  ]);
  const playable = allMatches.filter((m) => m.participants.some((p) => p.entryId));

  return (
    <div>
      <h2>Live</h2>
      {playable.length === 0 ? (
        <div className="adm-table-wrap"><div className="adm-empty"><p>Niciun meci de gestionat. Generează bracket-ul în tab-ul Bracket.</p></div></div>
      ) : (
        <div className="adm-live-grid">
          {playable.map((m) => (
            <MatchLiveCard key={m.id} m={m} tournamentId={tournamentId} comments={commentsByMatch[m.id] ?? []} />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Append live-tab styles to admin.css**

```css
/* --- Admin Live tab --- */
.adm-live-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
.adm-live-card { background: var(--blg-surface-1); border: 1px solid var(--adm-line); border-radius: var(--adm-radius); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.adm-live-card.is-live { border-color: rgba(31, 230, 168, 0.4); }
.adm-live-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.adm-live-teams { display: flex; flex-direction: column; gap: 2px; font-size: var(--fs-body-s); color: var(--fg-2); }
.adm-live-teams .vs { color: var(--fg-4); font-size: var(--fs-caption); }
.adm-live-teams b { color: var(--fg-1); font-variant-numeric: tabular-nums; }
.adm-live-stream { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.adm-input { background: var(--blg-surface-2); border: 1px solid var(--adm-line); border-radius: var(--adm-radius-sm); padding: 8px 11px; color: var(--fg-1); font: inherit; font-size: var(--fs-body-s); flex: 1 1 180px; }
.adm-input-sm { flex: 0 0 auto; }
.adm-hint { color: var(--blg-win-green); font-size: var(--fs-caption); }
.adm-live-cmt { border-top: 1px solid var(--border-divider); padding-top: 12px; }
.adm-cmt-form { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; }
.adm-cmt-list { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.adm-cmt-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; border-radius: var(--adm-radius-sm); background: var(--blg-white-06); border-left: 3px solid var(--fg-4); font-size: var(--fs-body-s); }
.adm-cmt-item.kind-score { border-left-color: var(--blg-purple-400); }
.adm-cmt-item.kind-highlight { border-left-color: var(--blg-mvp-gold); }
.adm-cmt-del { background: none; border: none; color: var(--fg-4); cursor: pointer; font-size: 16px; line-height: 1; }
.adm-cmt-del:hover { color: var(--blg-loss); }
```

- [ ] **Step 6: Typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: no source errors. (`useActionState` import from "react"; `Commentary` type imported.)

- [ ] **Step 7: Commit**

```bash
git add src/app/components/Poller.tsx "src/app/admin/tournaments/[id]/live" src/app/admin/admin.css
git commit -m "feat(live): admin Live tab (live toggle, stream, play-by-play commentary) + Poller"
```

---

### Task 4: Public /live wiring

**Files:**
- Modify (replace): `src/app/live/page.tsx`
- Modify: `src/app/live/LiveClient.tsx` (optional fields, youtubeId from stream, commentary panel)

**Interfaces:**
- Consumes: `getLiveMatches`, `getCommentaryForMatch`, `liveStageLabel`, `getGamesMap`, `Commentary`, `<Poller/>`.

- [ ] **Step 1: Rewrite the live page (DB + poller)**

```tsx
// src/app/live/page.tsx
import { getGamesMap } from "../lib/db/queries/games";
import { getLiveMatches, getCommentaryForMatch } from "../lib/db/queries/live";
import { liveStageLabel } from "../lib/tournament/live";
import { Poller } from "../components/Poller";
import LiveClient, { type LiveMatch } from "./LiveClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live Acum — BLG Hub" };

export default async function LivePage() {
  const [GAMES, live] = await Promise.all([getGamesMap(), getLiveMatches()]);
  const matches: LiveMatch[] = live.map((m) => ({
    matchId: m.matchId,
    game: m.game,
    a: m.a, b: m.b, sa: m.sa, sb: m.sb,
    stage: liveStageLabel(m.roundLabel, m.bracket),
    streamUrl: m.streamUrl,
  }));
  const comments = matches.length ? await getCommentaryForMatch(matches[0].matchId) : [];
  const commentsByMatch: Record<number, { id: number; body: string; kind: string }[]> = {};
  if (matches.length) commentsByMatch[matches[0].matchId] = comments.map((c) => ({ id: c.id, body: c.body, kind: c.kind }));

  return (
    <>
      <Poller />
      <LiveClient GAMES={GAMES} matches={matches} commentsByMatch={commentsByMatch} />
    </>
  );
}
```

Note: commentary is loaded for the *first* live match (the default selection). When the user switches matches client-side, the panel shows whatever is preloaded; matches without preloaded commentary show an empty panel. (Loading per-selection commentary without an API route is out of scope for D; the first/default live match — the common case — has its timeline.)

- [ ] **Step 2: Adapt LiveClient — props/types**

Replace the `LiveMatch` type and `Props`, and export the type:

```tsx
// near top of src/app/live/LiveClient.tsx, replacing the existing LiveMatch type + Props
import { youtubeIdFromUrl } from "../lib/tournament/live";

export type LiveMatch = {
  matchId: number;
  game: string;
  a: string;
  b: string;
  sa: number;
  sb: number;
  stage: "semis" | "final";
  streamUrl: string | null;
  map?: string;
  viewers?: string;
};

type Cmt = { id: number; body: string; kind: string };

type Props = {
  GAMES: Record<string, GameView>;
  matches: LiveMatch[];
  commentsByMatch: Record<number, Cmt[]>;
};

export default function LiveClient({ GAMES, matches, commentsByMatch }: Props) {
  const [idx, setIdx] = useState(0);
  if (!matches.length) {
    return (
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Live <span className="accent">Acum</span></h1>
        <p>Niciun meci live momentan. Revino în timpul unui turneu.</p>
      </section>
    );
  }
  const m = matches[idx];
  const g = GAMES[m.game];
  const ytId = youtubeIdFromUrl(m.streamUrl);
  const comments = commentsByMatch[m.matchId] ?? [];
```

- [ ] **Step 3: Adapt LiveClient — iframe + meta + commentary panel**

Change the iframe `src` to use `ytId`, make `viewers`/`map` conditional, and add a commentary panel after the score `meta` block. Replace the iframe element:

```tsx
            {ytId ? (
              <iframe
                key={ytId}
                className="player"
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0`}
                title={`${m.a} vs ${m.b}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <div className="player player-empty">Stream indisponibil</div>
            )}
```

Replace the meta subtitle line (the `body-s mono` div) with conditional `viewers`/`map`:

```tsx
                <div className="body-s mono" style={{ letterSpacing: "0.1em" }}>
                  {m.stage === "semis" ? "Semifinală" : "Finală"} · BO3{m.map ? ` · ${m.map}` : ""}{m.viewers ? ` · ${m.viewers} spectatori` : ""}
                </div>
```

In the "Schimbă meciul" picker, make viewers conditional:

```tsx
                  <div className="sub">{gg?.short ?? mm.game}{mm.viewers ? ` · ${mm.viewers} viewers` : ""}</div>
```

Add a commentary panel right after the closing `</div>` of the `meta` block (before the `ls-head` "Alte stream-uri"):

```tsx
          {comments.length > 0 && (
            <div className="live-cmt">
              <div className="ls-eyebrow">Play-by-play</div>
              <ul className="live-cmt-list">
                {comments.map((c) => (
                  <li key={c.id} className={`live-cmt-item kind-${c.kind}`}>{c.body}</li>
                ))}
              </ul>
            </div>
          )}
```

- [ ] **Step 4: Append public commentary styles to globals.css**

```css
/* --- Live play-by-play --- */
.live-cmt { margin-top: 24px; }
.live-cmt-list { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.live-cmt-item { padding: 10px 14px; border-radius: 10px; background: var(--blg-white-06); border-left: 3px solid var(--fg-4); }
.live-cmt-item.kind-score { border-left-color: var(--blg-purple-400); }
.live-cmt-item.kind-highlight { border-left-color: var(--blg-mvp-gold); }
.player-empty { display: grid; place-items: center; color: var(--fg-4); min-height: 200px; background: var(--blg-surface-2); border-radius: 12px; }
```

- [ ] **Step 5: Typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: no source errors. `LiveClient` default export still works; `LiveMatch` exported.

- [ ] **Step 6: Commit**

```bash
git add src/app/live/page.tsx src/app/live/LiveClient.tsx src/app/globals.css
git commit -m "feat(live): wire public /live to DB live matches + commentary + 5s polling"
```

---

### Task 5: Public /bracket wiring

**Files:**
- Modify (replace data source): `src/app/bracket/page.tsx`

**Interfaces:**
- Consumes: `getPublicBrackets`, `getGamesMap`, `<Poller/>`. Keep the existing `MatchCard` component + `bracket-full`/`rounds` markup; only swap `BRACKETS` → `getPublicBrackets()` and add `<Poller/>` + empty state.

- [ ] **Step 1: Rewrite the bracket page data source**

Keep the `MatchCard` function as-is. Replace the imports + default export:

```tsx
// src/app/bracket/page.tsx — replace the BRACKETS import line:
import { getGamesMap } from "../lib/db/queries/games";
import { getPublicBrackets } from "../lib/db/queries/live";
import { Poller } from "../components/Poller";
import type { PublicMatch } from "../lib/tournament/live";
```

Update `MatchCard`'s param type from `BracketMatch` to `PublicMatch` (same shape: `{a,b,sa,sb,live?,done?}`). Then the default export:

```tsx
export default async function BracketPage() {
  const [GAMES, brackets] = await Promise.all([getGamesMap(), getPublicBrackets()]);
  return (
    <>
      <Poller />
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Bracket-uri <span className="accent">Active</span></h1>
        <p>Toate competițiile în desfășurare. Sferturi, semifinale, finale — pe fiecare joc, în timp real.</p>
      </section>

      <div className="ls-wrap">
        {brackets.length === 0 && (
          <section className="ls-section"><div className="ls-head"><div><h2 className="ls-title">Niciun bracket activ</h2><p className="ls-sub">Bracket-urile apar aici când un turneu e generat.</p></div></div></section>
        )}
        {brackets.map((b) => {
          const g = GAMES[b.game];
          return (
            <section className="ls-section" key={b.tournamentId}>
              <div className="ls-head">
                <div>
                  <div className="ls-eyebrow">{g?.short ?? b.game} · {b.title.length > 24 ? b.title.slice(0, 24) : b.title}</div>
                  <h2 className="ls-title">{b.title}</h2>
                  <p className="ls-sub">{b.format}</p>
                </div>
              </div>
              <div className="bracket-full">
                <div className="rounds">
                  {b.rounds.map((r) => {
                    const isFinal = /final/i.test(r.label);
                    return (
                      <div className="round" key={r.label}>
                        <div>
                          <div className="round-label">{r.label}</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: isFinal ? 16 : 24 }}>
                            {r.matches.map((m, i) => (
                              <MatchCard key={i} m={m} accent={m.live ? "live" : isFinal ? "final" : undefined} />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
```

- [ ] **Step 2: Typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: no source errors. `MatchCard` now takes `PublicMatch`; `BracketMatch` import removed.

- [ ] **Step 3: Commit**

```bash
git add src/app/bracket/page.tsx
git commit -m "feat(live): wire public /bracket to DB brackets + 5s polling"
```

---

### Task 6: Apply migration + live verification + final

**Files:** none (DB + verification); fixes land in the owning task's files.

- [ ] **Step 1: Apply migration 0002 to Neon**

Run: `node_modules/.bin/drizzle-kit migrate`
Expected: `0002_*.sql` applied; `commentary` table + `commentary_kind` enum exist on Neon. Verify with the Neon MCP (`run_sql`: `select to_regclass('public.commentary')`) or `drizzle-kit` output.

- [ ] **Step 2: Run all tests + typecheck**

Run: `node_modules/.bin/vitest run && node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -10`
Expected: all suites PASS (workspace + live + single-elim); no source type errors.

- [ ] **Step 3: Start a fresh dev server + verify public pages (no auth needed)**

`pnpm dev` fresh. Then:
- `/bracket` renders real DB brackets (Tournament 26 Aurochs League single_elim should appear) with a `<Poller/>` quietly refreshing; check console for no errors.
- `/live` with no live match shows the empty state ("Niciun meci live momentan").
- Optionally (admin, requires login the agent can't do): in workspace Live tab mark a match live + post commentary, then confirm `/live` shows it after a poll tick.

Capture a screenshot of `/bracket` (now DB-driven) as proof.

- [ ] **Step 4: Final commit (only if polish remains)**

```bash
git add -A && git commit -m "chore(live): final polish after verification" || echo "nothing to commit"
```

---

## Self-Review

**Spec coverage:**
- §3 commentary schema → Task 1. ✓
- §4 pure helpers → Task 1; queries → Task 2; admin actions → Task 3; Poller → Task 3. ✓
- §5 admin Live tab → Task 3. ✓
- §6 public /live → Task 4; public /bracket → Task 5. ✓
- §8 TDD helpers → Task 1. ✓
- Migration applied → Task 6. ✓

**Placeholder scan:** No TBD/TODO. The per-selection commentary limitation on `/live` (only the default match preloaded) is an explicit, documented scope choice, not a placeholder. ✓

**Type consistency:** `PublicMatch`/`PublicBracketRow`/`PublicBracketBundle` defined in `lib/tournament/live` (Task 1) and consumed by queries (Task 2) + `/bracket` (Task 5). `LiveMatch` defined+exported in `LiveClient` (Task 4) and built in `live/page` (Task 4). `LiveMatchView` from queries (Task 2) feeds `live/page` mapping. Action signatures (`setMatchLive(matchId, tournamentId, live)`, `setMatchStream(matchId, tournamentId, prev, fd)`, `addCommentary(matchId, tournamentId, prev, fd)`, `deleteCommentary(id, tournamentId)`) match the `.bind` calls in `MatchLiveCard`. `Commentary` type from schema used in queries + card + page. ✓
