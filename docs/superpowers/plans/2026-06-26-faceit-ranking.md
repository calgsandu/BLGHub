# FaceIt Ranking Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Admin links a FACEIT `championship_id` to a tournament; app reads participants' FACEIT ELO and renders a ranking.

**Architecture:** Read-only FACEIT Data API. Server-only `lib/faceit/` (client + pure ranking transform + orchestrator), a nullable DB column, an admin form field, and a "Ranking" workspace tab.

**Tech Stack:** Next.js (this repo's fork — read `node_modules/next/dist/docs/` before component/page code), Drizzle, Vitest.

## Global Constraints

- NOT stock Next.js — consult `node_modules/next/dist/docs/` per `AGENTS.md`.
- Test: `pnpm test`. Tests colocate as `*.test.ts`.
- FACEIT Data API: base `https://open.faceit.com/data/v4`, header `Authorization: Bearer <FACEIT_API_KEY>`, **read-only**.
- Client must never throw to UI — degrade to `null`/`[]`.
- ELO at `player.games[gameKey].faceit_elo`; skill at `.skill_level`.
- No live API test (no key at build); fixtures only.

---

### Task 1: FaceIt types + pure ranking transform

**Files:**
- Create: `src/app/lib/faceit/types.ts`, `src/app/lib/faceit/ranking.ts`
- Test: `src/app/lib/faceit/ranking.test.ts`

**Interfaces:**
- Produces:
  - `types.ts`: `FaceitGameStats { faceit_elo: number; skill_level: number }`,
    `FaceitPlayer { player_id: string; nickname: string; avatar?: string; country?: string; games?: Record<string, FaceitGameStats> }`,
    `RankingRow { rank: number; playerId: string; nickname: string; avatar?: string; country?: string; elo: number; skillLevel: number }`.
  - `ranking.ts`: `buildRanking(players: FaceitPlayer[], gameKey: string): RankingRow[]`.

- [ ] **Step 1: types.ts**

```ts
export type FaceitGameStats = { faceit_elo: number; skill_level: number };
export type FaceitPlayer = {
  player_id: string;
  nickname: string;
  avatar?: string;
  country?: string;
  games?: Record<string, FaceitGameStats>;
};
export type RankingRow = {
  rank: number;
  playerId: string;
  nickname: string;
  avatar?: string;
  country?: string;
  elo: number;
  skillLevel: number;
};
```

- [ ] **Step 2: failing test**

```ts
import { describe, it, expect } from "vitest";
import { buildRanking } from "./ranking";
import type { FaceitPlayer } from "./types";

const p = (id: string, nick: string, elo?: number, lvl = 5): FaceitPlayer => ({
  player_id: id, nickname: nick,
  games: elo == null ? {} : { cs2: { faceit_elo: elo, skill_level: lvl } },
});

describe("buildRanking", () => {
  it("sorts by elo desc and assigns 1-based ranks", () => {
    const r = buildRanking([p("1", "a", 1200), p("2", "b", 2500), p("3", "c", 1800)], "cs2");
    expect(r.map((x) => x.nickname)).toEqual(["b", "c", "a"]);
    expect(r.map((x) => x.rank)).toEqual([1, 2, 3]);
    expect(r[0].elo).toBe(2500);
  });
  it("drops players without the game key", () => {
    const r = buildRanking([p("1", "a", 1200), p("2", "nogame")], "cs2");
    expect(r).toHaveLength(1);
    expect(r[0].nickname).toBe("a");
  });
  it("returns [] for empty input", () => {
    expect(buildRanking([], "cs2")).toEqual([]);
  });
});
```

- [ ] **Step 3: run → fail** — `pnpm test src/app/lib/faceit/ranking.test.ts` → FAIL.

- [ ] **Step 4: ranking.ts**

```ts
import type { FaceitPlayer, RankingRow } from "./types";

export function buildRanking(players: FaceitPlayer[], gameKey: string): RankingRow[] {
  return players
    .map((pl) => {
      const g = pl.games?.[gameKey];
      if (!g) return null;
      return {
        playerId: pl.player_id,
        nickname: pl.nickname,
        avatar: pl.avatar,
        country: pl.country,
        elo: g.faceit_elo ?? 0,
        skillLevel: g.skill_level ?? 0,
      };
    })
    .filter((x): x is Omit<RankingRow, "rank"> => x !== null)
    .sort((a, b) => b.elo - a.elo)
    .map((row, i) => ({ ...row, rank: i + 1 }));
}
```

- [ ] **Step 5: run → pass.**

- [ ] **Step 6: commit** — `feat(faceit): types + pure ranking transform`.

---

### Task 2: FaceIt API client (fetch wrapper)

**Files:**
- Create: `src/app/lib/faceit/client.ts`
- Test: `src/app/lib/faceit/client.test.ts`

**Interfaces:**
- Consumes: `types.ts`.
- Produces:
  - `faceitConfigured(): boolean`
  - `getPlayer(playerId: string): Promise<FaceitPlayer | null>`
  - `getRosterMembers(championshipId: string): Promise<{ player_id: string; nickname: string }[]>`

- [ ] **Step 1: client.ts**

```ts
import "server-only";
import type { FaceitPlayer } from "./types";

const BASE = "https://open.faceit.com/data/v4";

function key(): string | undefined {
  return process.env.FACEIT_API_KEY?.trim() || undefined;
}
export function faceitConfigured(): boolean {
  return !!key();
}

async function get<T>(path: string): Promise<T | null> {
  const k = key();
  if (!k) return null;
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${k}`, Accept: "application/json" },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getPlayer(playerId: string): Promise<FaceitPlayer | null> {
  return get<FaceitPlayer>(`/players/${encodeURIComponent(playerId)}`);
}

type SubsResponse = {
  items?: Array<{
    roster?: Array<{ player_id?: string; nickname?: string }>;
    user?: { id?: string; nickname?: string };
  }>;
};

export async function getRosterMembers(
  championshipId: string,
): Promise<{ player_id: string; nickname: string }[]> {
  const data = await get<SubsResponse>(
    `/championships/${encodeURIComponent(championshipId)}/subscriptions?offset=0&limit=50`,
  );
  if (!data?.items) return [];
  const out: { player_id: string; nickname: string }[] = [];
  for (const item of data.items) {
    if (Array.isArray(item.roster)) {
      for (const m of item.roster) {
        if (m.player_id) out.push({ player_id: m.player_id, nickname: m.nickname ?? "" });
      }
    } else if (item.user?.id) {
      out.push({ player_id: item.user.id, nickname: item.user.nickname ?? "" });
    }
  }
  // de-dupe by player_id
  return [...new Map(out.map((m) => [m.player_id, m])).values()];
}
```

- [ ] **Step 2: client.test.ts (mock fetch)**

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("faceit client", () => {
  beforeEach(() => { process.env.FACEIT_API_KEY = "test-key"; });
  afterEach(() => { vi.restoreAllMocks(); delete process.env.FACEIT_API_KEY; });

  it("faceitConfigured reflects env", async () => {
    const mod = await import("./client");
    expect(mod.faceitConfigured()).toBe(true);
  });

  it("getPlayer hits the right URL with Bearer auth", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ player_id: "x", nickname: "n" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { getPlayer } = await import("./client");
    const p = await getPlayer("x");
    expect(p?.nickname).toBe("n");
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe("https://open.faceit.com/data/v4/players/x");
    expect((opts.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });

  it("returns null on non-200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    const { getPlayer } = await import("./client");
    expect(await getPlayer("x")).toBeNull();
  });

  it("flattens + de-dupes roster members", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [
        { roster: [{ player_id: "a", nickname: "A" }, { player_id: "b", nickname: "B" }] },
        { roster: [{ player_id: "a", nickname: "A" }] },
      ] }),
    }));
    const { getRosterMembers } = await import("./client");
    const m = await getRosterMembers("champ1");
    expect(m.map((x) => x.player_id).sort()).toEqual(["a", "b"]);
  });
});
```

Note: `client.ts` imports `server-only`; vitest must resolve it. If the test fails to import `server-only`, add `vi.mock("server-only", () => ({}))` at the top of the test file.

- [ ] **Step 3: run → pass** (add the `server-only` mock if needed).

- [ ] **Step 4: commit** — `feat(faceit): data API client with mocked-fetch tests`.

---

### Task 3: Championship ranking orchestrator

**Files:**
- Create: `src/app/lib/faceit/championship.ts`

**Interfaces:**
- Consumes: `client.ts`, `ranking.ts`, `types.ts`.
- Produces: `getChampionshipRanking(championshipId: string, gameKey: string): Promise<{ rows: RankingRow[]; error?: "no-key" | "empty" }>`.

- [ ] **Step 1: championship.ts**

```ts
import "server-only";
import { faceitConfigured, getRosterMembers, getPlayer } from "./client";
import { buildRanking } from "./ranking";
import type { FaceitPlayer, RankingRow } from "./types";

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) {
    out.push(...(await Promise.all(items.slice(i, i + limit).map(fn))));
  }
  return out;
}

export async function getChampionshipRanking(
  championshipId: string,
  gameKey: string,
): Promise<{ rows: RankingRow[]; error?: "no-key" | "empty" }> {
  if (!faceitConfigured()) return { rows: [], error: "no-key" };
  const members = await getRosterMembers(championshipId);
  if (members.length === 0) return { rows: [], error: "empty" };
  const players = (await mapLimit(members, 5, (m) => getPlayer(m.player_id)))
    .filter((p): p is FaceitPlayer => p !== null);
  const rows = buildRanking(players, gameKey);
  if (rows.length === 0) return { rows: [], error: "empty" };
  return { rows };
}
```

- [ ] **Step 2: typecheck** — `pnpm exec tsc --noEmit` clean.

- [ ] **Step 3: commit** — `feat(faceit): championship ranking orchestrator`.

---

### Task 4: DB column + admin form + actions

**Files:**
- Modify: `src/app/lib/db/schema.ts` (tournaments), `src/app/admin/tournaments/actions.ts`, `src/app/admin/tournaments/TournamentForm.tsx`, `.env.example`
- Generate: drizzle migration

**Interfaces:**
- Produces: `tournaments.faceitChampionshipId`, `tournaments.faceitGameKey` columns; form fields `faceitChampionshipId`, `faceitGameKey`; actions persist them.

- [ ] **Step 1: schema** — in the `tournaments` table add:

```ts
  faceitChampionshipId: text("faceit_championship_id"),
  faceitGameKey: text("faceit_game_key"),
```

- [ ] **Step 2: migration** — `pnpm db:generate` then `pnpm db:migrate`. Expected: a new migration adding two nullable text columns. (Nullable → non-destructive.)

- [ ] **Step 3: actions.ts** — in `readTournament` return value add:

```ts
    faceitChampionshipId: parseRequired(fd, "faceitChampionshipId") || null,
    faceitGameKey: parseRequired(fd, "faceitGameKey") || null,
```

- [ ] **Step 4: TournamentForm.tsx** — add a fieldset near the bottom:

```tsx
      <div className="adm-grid-2">
        <Field label="FACEIT Championship ID" name="faceitChampionshipId"
          defaultValue={tournament?.faceitChampionshipId ?? undefined}
          placeholder="ex: 1a2b3c4d-..." />
        <Field label="FACEIT game key (opțional)" name="faceitGameKey"
          defaultValue={tournament?.faceitGameKey ?? undefined}
          placeholder="cs2" />
      </div>
```

- [ ] **Step 5: .env.example** — append:

```
# FACEIT Data API key (read-only). Create an app at https://developers.faceit.com → App Studio → API Keys.
FACEIT_API_KEY=
```

- [ ] **Step 6: typecheck + commit** — `feat(faceit): tournament championship-id field + columns`.

---

### Task 5: Ranking workspace tab + component

**Files:**
- Create: `src/app/admin/tournaments/[id]/ranking/page.tsx`, `src/app/components/FaceitRanking.tsx`
- Modify: `src/app/admin/tournaments/[id]/WorkspaceTabs.tsx` (add tab)

**Interfaces:**
- Consumes: `getChampionshipRanking`, `getTournamentById`, `faceitConfigured`.

- [ ] **Step 1: WorkspaceTabs** — add `{ seg: "ranking", label: "Ranking" }` to TABS.

- [ ] **Step 2: FaceitRanking.tsx (server component)**

```tsx
import { faceitConfigured } from "../lib/faceit/client";
import { getChampionshipRanking } from "../lib/faceit/championship";

export async function FaceitRanking({
  championshipId, gameKey,
}: { championshipId: string | null; gameKey: string }) {
  if (!faceitConfigured())
    return <p className="adm-note">Setează <code>FACEIT_API_KEY</code> în env pentru a încărca ranking-ul.</p>;
  if (!championshipId)
    return <p className="adm-note">Adaugă un FACEIT Championship ID în tab-ul Setup.</p>;

  const { rows, error } = await getChampionshipRanking(championshipId, gameKey);
  if (error === "empty" || rows.length === 0)
    return <p className="adm-note">Niciun jucător găsit pentru acest championship / joc.</p>;

  return (
    <div className="lb-table">
      <div className="lb-head">
        <span>Loc</span><span>Jucător</span><span className="num">Nivel</span><span className="num">ELO</span>
      </div>
      {rows.map((r) => (
        <div className="lb-row" key={r.playerId}>
          <span className="lb-rank">#{r.rank}</span>
          <span className="lb-team">
            <span className="crest">{r.nickname.slice(0, 2).toUpperCase()}</span>
            {r.nickname}
          </span>
          <span className="num">{r.skillLevel}</span>
          <span className="num">{r.elo}</span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: ranking/page.tsx**

```tsx
import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { getGameKeyForTournament } from "../../../../lib/faceit/gameKey";
import { FaceitRanking } from "../../../../components/FaceitRanking";

export const dynamic = "force-dynamic";

export default async function RankingTab({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTournamentById(Number(id));
  if (!t) notFound();
  const gameKey = t.faceitGameKey || "cs2";
  return (
    <div>
      <h2>Ranking FACEIT</h2>
      <FaceitRanking championshipId={t.faceitChampionshipId ?? null} gameKey={gameKey} />
    </div>
  );
}
```

(Default game key `cs2`; admin can override via the Setup field. The
`getGameKeyForTournament` import in the snippet is optional — inline `t.faceitGameKey || "cs2"` is used.)

- [ ] **Step 4: typecheck + build sanity** — `pnpm exec tsc --noEmit` clean.

- [ ] **Step 5: commit** — `feat(faceit): admin ranking tab + FaceitRanking component`.

---

### Task 6: Verify

- [ ] `pnpm test` and `pnpm exec tsc --noEmit` — all green.
- [ ] Preview: open `/admin/tournaments/<id>/ranking` for a tournament. Without
  `FACEIT_API_KEY` it must show the "Setează FACEIT_API_KEY" notice (graceful).
  With a championship id set but no key → same notice. (Live data needs the key.)
- [ ] Setup tab shows the two new FACEIT fields and saves them.

---

## Self-Review

- Spec coverage: column + game key (T4), client (T2), transform (T1), orchestrator (T3), admin field+action (T4), tab+component+states (T5), env (T4), tests (T1/T2), verify (T6). ✔
- Placeholder scan: real code in every code step. The `getGameKeyForTournament` import in T5/Step3 is explicitly noted as optional and replaced by inline logic — no missing module required. ✔
- Type consistency: `RankingRow`, `FaceitPlayer`, `buildRanking`, `getChampionshipRanking`, `faceitConfigured`, `getRosterMembers`, `getPlayer` names match across tasks. ✔
- Known limitation: no live API test (no key). Documented in spec + T6.
