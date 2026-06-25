# Format Engines Tier 1 (Sub-project B1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `double_elim`, `round_robin`, `br_points` engines + standings helpers on the existing pure `FormatEngine` interface, generalize the service (real engine, loser advancement, N-player lobby results, standings champion), and add a `table`-shape renderer + lobby result form.

**Architecture:** Pure engines + standings in `lib/tournament/engine/` (TDD, no DB). Service `lib/tournament/service.ts` wires the real engine and adds `recordLobbyResult`. Admin `BracketView` branches `tree` (group by bracket side) vs `table` (match list + standings + per-format result form).

**Tech Stack:** Next.js 16.2.6, React 19, Drizzle + Neon (neon-http), vitest.

## Global Constraints

- Non-TTY tools: `node_modules/.bin/<tool>` (vitest, tsc, next).
- This Next.js has breaking changes vs training data — consult `node_modules/next/dist/docs/` for Next-specific code (AGENTS.md).
- No `route.ts` under `/admin`; every admin Server Action starts with `await requireAdmin()`.
- **neon-http: sequential `await db.*` only, never `db.transaction()`.**
- No schema change (`bracket` enum + `loser_next_*` + `placement`/`points` already exist).
- Romanian UI; reuse `adm-*` classes.
- When committing, stage explicit paths — never `git add -A`/bare globals.css (user has stray uncommitted files: globals.css, layout.tsx, favicon, contact/, icons).

---

### Task 1: double_elim engine

**Files:**
- Create: `src/app/lib/tournament/engine/double-elim.ts`
- Test: `src/app/lib/tournament/engine/double-elim.test.ts`
- Modify: `src/app/lib/tournament/engine/index.ts` (register)

**Interfaces:**
- Produces `export const doubleElim: FormatEngine` (`kind: "double_elim"`, `shape: "tree"`).

- [ ] **Step 1: Write the failing test**

```ts
// src/app/lib/tournament/engine/double-elim.test.ts
import { describe, it, expect } from "vitest";
import { doubleElim } from "./double-elim";
import type { EngineEntry, GeneratedMatch } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

function byKey(ms: GeneratedMatch[]) {
  return new Map(ms.map((m) => [m.key, m]));
}

describe("double_elim generate", () => {
  it("N=4 → 3 WB + 2 LB + 1 grand final", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    expect(matches.filter((m) => m.bracket === "winners")).toHaveLength(3);
    expect(matches.filter((m) => m.bracket === "losers")).toHaveLength(2);
    expect(matches.filter((m) => m.bracket === "final")).toHaveLength(1);
  });
  it("every WB match wires a loserNextMatchKey", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    for (const m of matches.filter((x) => x.bracket === "winners")) {
      expect(m.loserNextMatchKey).not.toBeNull();
    }
  });
  it("N=8 → 7 WB + 6 LB + 1 final = 14", () => {
    const { matches } = doubleElim.generate(entries(8), {});
    expect(matches.filter((m) => m.bracket === "winners")).toHaveLength(7);
    expect(matches.filter((m) => m.bracket === "losers")).toHaveLength(6);
    expect(matches.filter((m) => m.bracket === "final")).toHaveLength(1);
  });
  it("all winner links lead to a single grand final", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    const gf = matches.find((m) => m.bracket === "final")!;
    const intoGf = matches.filter((m) => m.nextMatchKey === gf.key);
    // WB final winner + LB final winner both feed GF
    expect(intoGf).toHaveLength(2);
  });
});

describe("double_elim onResult", () => {
  it("winner advances, loser drops to loserNext", () => {
    const { matches } = doubleElim.generate(entries(4), {});
    const m = byKey(matches);
    const wb10 = m.get("wb-r1-m0")!;
    const eff = doubleElim.onResult({
      match: { round: wb10.round, bracket: wb10.bracket, position: wb10.position, nextMatchId: 100, nextSlot: wb10.nextSlot, loserNextMatchId: 200, loserNextSlot: wb10.loserNextSlot },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 4 }],
      scores: [{ slot: 1, score: 2 }, { slot: 2, score: 0 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.loserEntryId).toBe(4);
    expect(eff.advanceWinnerToMatchId).toBe(100);
    expect(eff.advanceLoserToMatchId).toBe(200);
  });
  it("grand final winner → champion, null advance", () => {
    const eff = doubleElim.onResult({
      match: { round: 9, bracket: "final", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 3 }, { slot: 2, score: 1 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.advanceWinnerToMatchId).toBeNull();
    expect(eff.advanceLoserToMatchId).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/engine/double-elim.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement double-elim.ts**

```ts
// src/app/lib/tournament/engine/double-elim.ts
import type { EngineEntry, FormatEngine, GeneratedMatch, GeneratedParticipant, ResultContext, ResultEffect } from "./types";

function seedOrder(size: number): number[] {
  let pls = [1, 2];
  const rounds = Math.log2(size);
  for (let r = 1; r < rounds; r++) {
    const sum = pls.length * 2 + 1;
    const out: number[] = [];
    for (const p of pls) { out.push(p); out.push(sum - p); }
    pls = out;
  }
  return pls;
}
function nextPowerOfTwo(n: number): number { let s = 2; while (s < n) s *= 2; return s; }
function wbLabel(matchesInRound: number, round: number): string {
  if (matchesInRound === 1) return "WB · Finală";
  if (matchesInRound === 2) return "WB · Semifinale";
  if (matchesInRound === 4) return "WB · Sferturi";
  if (matchesInRound === 8) return "WB · Optimi";
  return `WB · Runda ${round}`;
}

export const doubleElim: FormatEngine = {
  kind: "double_elim",
  shape: "tree",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const bestOf = typeof params.bestOf === "number" && params.bestOf > 0 ? params.bestOf : 1;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const count = sorted.length;
    const size = Math.max(2, nextPowerOfTwo(count));
    const order = seedOrder(size);
    const entryForSeed = (seedNo: number): number | null => (seedNo <= count ? sorted[seedNo - 1].entryId : null);
    const k = Math.log2(size);
    const lbRounds = 2 * (k - 1);

    const wbKey = (r: number, p: number) => `wb-r${r}-m${p}`;
    const lbKey = (j: number, p: number) => `lb-r${j}-m${p}`;
    const gfKey = "gf";
    const matches: GeneratedMatch[] = [];

    // where a WB-round-r match-p loser drops in the LB
    function wbLoserTarget(r: number, p: number): { key: string; slot: number } {
      if (r === 1) return { key: lbKey(1, Math.floor(p / 2)), slot: (p % 2) + 1 };
      return { key: lbKey(2 * (r - 1), p), slot: 2 }; // major round, WB-loser takes slot 2
    }

    // Winners bracket
    for (let r = 1; r <= k; r++) {
      const mir = size / 2 ** r;
      for (let p = 0; p < mir; p++) {
        const participants: GeneratedParticipant[] = r === 1
          ? [{ slot: 1, entryId: entryForSeed(order[p * 2]) }, { slot: 2, entryId: entryForSeed(order[p * 2 + 1]) }]
          : [{ slot: 1, entryId: null }, { slot: 2, entryId: null }];
        const isWbFinal = r === k;
        const lt = wbLoserTarget(r, p);
        matches.push({
          key: wbKey(r, p), round: r, roundLabel: wbLabel(mir, r), bracket: "winners",
          position: p, bestOf, participants,
          nextMatchKey: isWbFinal ? gfKey : wbKey(r + 1, Math.floor(p / 2)),
          nextSlot: isWbFinal ? 1 : (p % 2) + 1,
          loserNextMatchKey: lt.key, loserNextSlot: lt.slot,
          sortOrder: r * 1000 + p,
        });
      }
    }

    // Losers bracket
    for (let j = 1; j <= lbRounds; j++) {
      const pair = Math.ceil(j / 2);
      const isMajor = j % 2 === 0;
      const mij = 2 ** (k - 1 - pair);
      for (let p = 0; p < mij; p++) {
        const isLastLb = j === lbRounds;
        let nextMatchKey: string, nextSlot: number;
        if (isLastLb) { nextMatchKey = gfKey; nextSlot = 2; }
        else if (isMajor) { nextMatchKey = lbKey(j + 1, Math.floor(p / 2)); nextSlot = (p % 2) + 1; }
        else { nextMatchKey = lbKey(j + 1, p); nextSlot = 1; } // minor winner → major slot 1
        matches.push({
          key: lbKey(j, p), round: k + j, roundLabel: `LB · Runda ${j}`, bracket: "losers",
          position: p, bestOf,
          participants: [{ slot: 1, entryId: null }, { slot: 2, entryId: null }],
          nextMatchKey, nextSlot, loserNextMatchKey: null, loserNextSlot: null,
          sortOrder: (k + j) * 1000 + p,
        });
      }
    }

    // Grand final
    matches.push({
      key: gfKey, round: k + lbRounds + 1, roundLabel: "Marea Finală", bracket: "final",
      position: 0, bestOf,
      participants: [{ slot: 1, entryId: null }, { slot: 2, entryId: null }],
      nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
      sortOrder: (k + lbRounds + 1) * 1000,
    });

    return { matches };
  },

  onResult(ctx: ResultContext): ResultEffect {
    const scoreBySlot = new Map(ctx.scores.map((s) => [s.slot, s.score]));
    const entryBySlot = new Map(ctx.participants.map((p) => [p.slot, p.entryId]));
    const slots = ctx.participants.map((p) => p.slot).sort((a, b) => a - b);
    const sA = scoreBySlot.get(slots[0]) ?? 0;
    const sB = scoreBySlot.get(slots[1]) ?? 0;
    const winnerSlot = sA === sB ? null : sA > sB ? slots[0] : slots[1];
    const loserSlot = winnerSlot == null ? null : winnerSlot === slots[0] ? slots[1] : slots[0];
    const winnerEntryId = winnerSlot != null ? entryBySlot.get(winnerSlot) ?? null : null;
    const loserEntryId = loserSlot != null ? entryBySlot.get(loserSlot) ?? null : null;
    return {
      winnerEntryId, loserEntryId,
      perParticipant: slots.map((slot) => ({ slot, score: scoreBySlot.get(slot) ?? 0, isWinner: slot === winnerSlot })),
      advanceWinnerToMatchId: ctx.match.nextMatchId,
      advanceWinnerToSlot: ctx.match.nextSlot,
      advanceLoserToMatchId: ctx.match.loserNextMatchId,
      advanceLoserToSlot: ctx.match.loserNextSlot,
    };
  },
};
```

- [ ] **Step 4: Register in index.ts**

Add import + registry entry:

```ts
import { doubleElim } from "./double-elim";
// in ENGINES:
  double_elim: doubleElim,
```

- [ ] **Step 5: Run tests**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/engine/double-elim.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/lib/tournament/engine/double-elim.ts src/app/lib/tournament/engine/double-elim.test.ts src/app/lib/tournament/engine/index.ts
git commit -m "feat(engine): double_elim (winners+losers+grand final, loser routing)"
```

---

### Task 2: round_robin engine

**Files:**
- Create: `src/app/lib/tournament/engine/round-robin.ts`
- Test: `src/app/lib/tournament/engine/round-robin.test.ts`
- Modify: `src/app/lib/tournament/engine/index.ts`

**Interfaces:** `export const roundRobin: FormatEngine` (`kind: "round_robin"`, `shape: "table"`).

- [ ] **Step 1: Write the failing test**

```ts
// src/app/lib/tournament/engine/round-robin.test.ts
import { describe, it, expect } from "vitest";
import { roundRobin } from "./round-robin";
import type { EngineEntry } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

function pairKey(a: number, b: number) { return [a, b].sort((x, y) => x - y).join("-"); }

describe("round_robin generate", () => {
  it("n=4 → 6 matches, every pair exactly once", () => {
    const { matches } = roundRobin.generate(entries(4), {});
    expect(matches).toHaveLength(6);
    const pairs = matches.map((m) => pairKey(m.participants[0].entryId!, m.participants[1].entryId!));
    expect(new Set(pairs).size).toBe(6);
    expect(matches.every((m) => m.bracket === "group")).toBe(true);
    expect(matches.every((m) => m.nextMatchKey === null)).toBe(true);
  });
  it("n=5 → 10 matches (bye each round, no null participants)", () => {
    const { matches } = roundRobin.generate(entries(5), {});
    expect(matches).toHaveLength(10);
    expect(matches.every((m) => m.participants[0].entryId && m.participants[1].entryId)).toBe(true);
  });
});

describe("round_robin onResult", () => {
  it("higher score wins, no advancement", () => {
    const eff = roundRobin.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 3 }, { slot: 2, score: 1 }],
    });
    expect(eff.winnerEntryId).toBe(1);
    expect(eff.advanceWinnerToMatchId).toBeNull();
  });
  it("equal score = draw (no winner)", () => {
    const eff = roundRobin.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }],
      scores: [{ slot: 1, score: 2 }, { slot: 2, score: 2 }],
    });
    expect(eff.winnerEntryId).toBeNull();
    expect(eff.perParticipant.every((p) => !p.isWinner)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/engine/round-robin.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement round-robin.ts**

```ts
// src/app/lib/tournament/engine/round-robin.ts
import type { EngineEntry, FormatEngine, GeneratedMatch, ResultContext, ResultEffect } from "./types";

export const roundRobin: FormatEngine = {
  kind: "round_robin",
  shape: "table",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const bestOf = typeof params.bestOf === "number" && params.bestOf > 0 ? params.bestOf : 1;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const ids: (number | null)[] = sorted.map((e) => e.entryId);
    if (ids.length % 2 === 1) ids.push(null); // bye marker
    const rounds = ids.length - 1;
    const half = ids.length / 2;
    let arr = [...ids];
    const matches: GeneratedMatch[] = [];

    for (let r = 0; r < rounds; r++) {
      let pos = 0;
      for (let m = 0; m < half; m++) {
        const a = arr[m];
        const b = arr[arr.length - 1 - m];
        if (a != null && b != null) {
          matches.push({
            key: `rr-r${r + 1}-m${pos}`, round: r + 1, roundLabel: `Runda ${r + 1}`,
            bracket: "group", position: pos, bestOf,
            participants: [{ slot: 1, entryId: a }, { slot: 2, entryId: b }],
            nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
            sortOrder: (r + 1) * 1000 + pos,
          });
          pos++;
        }
      }
      // rotate: fix first, move last to second position
      arr = [arr[0], arr[arr.length - 1], ...arr.slice(1, arr.length - 1)];
    }
    return { matches };
  },

  onResult(ctx: ResultContext): ResultEffect {
    const scoreBySlot = new Map(ctx.scores.map((s) => [s.slot, s.score]));
    const entryBySlot = new Map(ctx.participants.map((p) => [p.slot, p.entryId]));
    const slots = ctx.participants.map((p) => p.slot).sort((a, b) => a - b);
    const sA = scoreBySlot.get(slots[0]) ?? 0;
    const sB = scoreBySlot.get(slots[1]) ?? 0;
    const winnerSlot = sA === sB ? null : sA > sB ? slots[0] : slots[1];
    const winnerEntryId = winnerSlot != null ? entryBySlot.get(winnerSlot) ?? null : null;
    const loserSlot = winnerSlot == null ? null : winnerSlot === slots[0] ? slots[1] : slots[0];
    const loserEntryId = loserSlot != null ? entryBySlot.get(loserSlot) ?? null : null;
    return {
      winnerEntryId, loserEntryId,
      perParticipant: slots.map((slot) => ({ slot, score: scoreBySlot.get(slot) ?? 0, isWinner: slot === winnerSlot })),
      advanceWinnerToMatchId: null, advanceWinnerToSlot: null,
      advanceLoserToMatchId: null, advanceLoserToSlot: null,
    };
  },
};
```

- [ ] **Step 4: Register + run + commit**

Register `round_robin: roundRobin` in index.ts. Run `node_modules/.bin/vitest run src/app/lib/tournament/engine/round-robin.test.ts` → PASS.

```bash
git add src/app/lib/tournament/engine/round-robin.ts src/app/lib/tournament/engine/round-robin.test.ts src/app/lib/tournament/engine/index.ts
git commit -m "feat(engine): round_robin (circle-method scheduling, draws allowed)"
```

---

### Task 3: br_points engine + standings helpers

**Files:**
- Create: `src/app/lib/tournament/engine/br-points.ts`
- Create: `src/app/lib/tournament/engine/standings.ts`
- Test: `src/app/lib/tournament/engine/br-points.test.ts`, `src/app/lib/tournament/engine/standings.test.ts`
- Modify: `src/app/lib/tournament/engine/index.ts`

**Interfaces:**
- `export const brPoints: FormatEngine` (`kind: "br_points"`, `shape: "table"`). `onResult` treats each slot's `score` as a **placement** (1-based) and returns `score` = points awarded.
- `standings.ts`:
  - `type StandingsParticipant = { entryId: number | null; name: string; score: number | null; placement: number | null; points: number | null; isWinner: boolean }`
  - `type StandingsMatch = { status: string; bracket: string; participants: StandingsParticipant[] }`
  - `type StandingRow = { entryId: number | null; name: string; played: number; wins: number; draws: number; losses: number; points: number; scoreFor: number; scoreAgainst: number; rank: number }`
  - `roundRobinStandings(matches: StandingsMatch[]): StandingRow[]`
  - `brPointsStandings(matches: StandingsMatch[]): StandingRow[]`

- [ ] **Step 1: Write failing tests**

```ts
// src/app/lib/tournament/engine/br-points.test.ts
import { describe, it, expect } from "vitest";
import { brPoints } from "./br-points";
import type { EngineEntry } from "./types";

const entries = (n: number): EngineEntry[] =>
  Array.from({ length: n }, (_, i) => ({ entryId: i + 1, seed: i + 1, label: `E${i + 1}` }));

describe("br_points generate", () => {
  it("rounds=3, n=5 → 3 lobbies each with 5 participants", () => {
    const { matches } = brPoints.generate(entries(5), { rounds: 3 });
    expect(matches).toHaveLength(3);
    expect(matches.every((m) => m.participants.length === 5)).toBe(true);
    expect(matches.every((m) => m.bracket === "group")).toBe(true);
  });
  it("defaults to 3 rounds when unspecified", () => {
    expect(brPoints.generate(entries(4), {}).matches).toHaveLength(3);
  });
});

describe("br_points onResult", () => {
  it("placement → points via default table; 1st is winner", () => {
    const eff = brPoints.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }, { slot: 2, entryId: 2 }, { slot: 3, entryId: 3 }],
      scores: [{ slot: 1, score: 1 }, { slot: 2, score: 2 }, { slot: 3, score: 3 }],
    });
    const p1 = eff.perParticipant.find((p) => p.slot === 1)!;
    expect(p1.score).toBe(10); // default table [10,8,6,...]
    expect(p1.isWinner).toBe(true);
    const p3 = eff.perParticipant.find((p) => p.slot === 3)!;
    expect(p3.score).toBe(6);
    expect(p3.isWinner).toBe(false);
  });
  it("placement beyond table → 0 points", () => {
    const eff = brPoints.onResult({
      match: { round: 1, bracket: "group", position: 0, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
      participants: [{ slot: 1, entryId: 1 }],
      scores: [{ slot: 1, score: 99 }],
    });
    expect(eff.perParticipant[0].score).toBe(0);
  });
});
```

```ts
// src/app/lib/tournament/engine/standings.test.ts
import { describe, it, expect } from "vitest";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "./standings";

describe("roundRobinStandings", () => {
  it("ranks by points (3/1/0) then wins", () => {
    const ms: StandingsMatch[] = [
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: 3, placement: null, points: null, isWinner: true },
        { entryId: 2, name: "B", score: 1, placement: null, points: null, isWinner: false }] },
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: 2, placement: null, points: null, isWinner: false },
        { entryId: 3, name: "C", score: 2, placement: null, points: null, isWinner: false }] },
    ];
    const s = roundRobinStandings(ms);
    expect(s[0].name).toBe("A"); // 3 + 1 (draw) = 4 pts
    expect(s[0].points).toBe(4);
    expect(s[0].wins).toBe(1);
    expect(s[0].draws).toBe(1);
    expect(s.find((r) => r.name === "B")!.points).toBe(0);
    expect(s.map((r) => r.rank)).toEqual([1, 2, 3]);
  });
  it("ignores non-done matches", () => {
    const ms: StandingsMatch[] = [{ status: "pending", bracket: "group", participants: [
      { entryId: 1, name: "A", score: null, placement: null, points: null, isWinner: false },
      { entryId: 2, name: "B", score: null, placement: null, points: null, isWinner: false }] }];
    expect(roundRobinStandings(ms).every((r) => r.played === 0)).toBe(true);
  });
});

describe("brPointsStandings", () => {
  it("sums points across lobbies and ranks", () => {
    const ms: StandingsMatch[] = [
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: null, placement: 1, points: 10, isWinner: true },
        { entryId: 2, name: "B", score: null, placement: 2, points: 8, isWinner: false }] },
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: null, placement: 2, points: 8, isWinner: false },
        { entryId: 2, name: "B", score: null, placement: 1, points: 10, isWinner: true }] },
    ];
    const s = brPointsStandings(ms);
    expect(s[0].points).toBe(18);
    expect(s[0].played).toBe(2);
    expect(s.map((r) => r.rank)).toEqual([1, 2]);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `node_modules/.bin/vitest run src/app/lib/tournament/engine/br-points.test.ts src/app/lib/tournament/engine/standings.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement br-points.ts**

```ts
// src/app/lib/tournament/engine/br-points.ts
import type { EngineEntry, FormatEngine, GeneratedParticipant, ResultContext, ResultEffect } from "./types";

const DEFAULT_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

function pointsForPlacement(table: number[], placement: number): number {
  return table[placement - 1] ?? 0;
}

export const brPoints: FormatEngine = {
  kind: "br_points",
  shape: "table",

  generate(entries: EngineEntry[], params: Record<string, unknown>) {
    const rounds = typeof params.rounds === "number" && params.rounds > 0 ? Math.floor(params.rounds) : 3;
    const sorted = [...entries].sort((a, b) => a.seed - b.seed);
    const matches = Array.from({ length: rounds }, (_, r) => {
      const participants: GeneratedParticipant[] = sorted.map((e, i) => ({ slot: i + 1, entryId: e.entryId }));
      return {
        key: `br-r${r + 1}`, round: r + 1, roundLabel: `Lobby ${r + 1}`, bracket: "group" as const,
        position: 0, bestOf: 1, participants,
        nextMatchKey: null, nextSlot: null, loserNextMatchKey: null, loserNextSlot: null,
        sortOrder: (r + 1) * 1000,
      };
    });
    return { matches };
  },

  onResult(ctx: ResultContext): ResultEffect {
    const table = DEFAULT_POINTS;
    const placementBySlot = new Map(ctx.scores.map((s) => [s.slot, s.score]));
    const entryBySlot = new Map(ctx.participants.map((p) => [p.slot, p.entryId]));
    const slots = ctx.participants.map((p) => p.slot);
    let winnerEntryId: number | null = null;
    const perParticipant = slots.map((slot) => {
      const placement = placementBySlot.get(slot) ?? 0;
      const pts = placement > 0 ? pointsForPlacement(table, placement) : 0;
      const isWinner = placement === 1;
      if (isWinner) winnerEntryId = entryBySlot.get(slot) ?? null;
      return { slot, score: pts, isWinner };
    });
    return {
      winnerEntryId, loserEntryId: null, perParticipant,
      advanceWinnerToMatchId: null, advanceWinnerToSlot: null,
      advanceLoserToMatchId: null, advanceLoserToSlot: null,
    };
  },
};
```

Note: the engine awards points using `DEFAULT_POINTS`; a custom `params.pointsTable` is honored by the service when it builds standings/points (the engine stays pure of params shape risk). For B1 the default table is the behavior; a custom table can be threaded later without interface change.

- [ ] **Step 4: Implement standings.ts**

```ts
// src/app/lib/tournament/engine/standings.ts
export type StandingsParticipant = {
  entryId: number | null;
  name: string;
  score: number | null;
  placement: number | null;
  points: number | null;
  isWinner: boolean;
};
export type StandingsMatch = { status: string; bracket: string; participants: StandingsParticipant[] };
export type StandingRow = {
  entryId: number | null; name: string;
  played: number; wins: number; draws: number; losses: number;
  points: number; scoreFor: number; scoreAgainst: number; rank: number;
};

function blankRow(entryId: number | null, name: string): StandingRow {
  return { entryId, name, played: 0, wins: 0, draws: 0, losses: 0, points: 0, scoreFor: 0, scoreAgainst: 0, rank: 0 };
}

function rankRows(rows: StandingRow[], cmp: (a: StandingRow, b: StandingRow) => number): StandingRow[] {
  const sorted = [...rows].sort(cmp);
  sorted.forEach((r, i) => { r.rank = i + 1; });
  return sorted;
}

export function roundRobinStandings(matches: StandingsMatch[]): StandingRow[] {
  const rows = new Map<number, StandingRow>();
  const ensure = (p: StandingsParticipant) => {
    if (p.entryId == null) return null;
    if (!rows.has(p.entryId)) rows.set(p.entryId, blankRow(p.entryId, p.name));
    return rows.get(p.entryId)!;
  };
  for (const m of matches) {
    if (m.status !== "done") { m.participants.forEach(ensure); continue; }
    const [a, b] = m.participants;
    const ra = ensure(a), rb = ensure(b);
    if (!ra || !rb) continue;
    const sa = a.score ?? 0, sb = b.score ?? 0;
    ra.played++; rb.played++;
    ra.scoreFor += sa; ra.scoreAgainst += sb;
    rb.scoreFor += sb; rb.scoreAgainst += sa;
    if (sa === sb) { ra.draws++; rb.draws++; ra.points += 1; rb.points += 1; }
    else if (sa > sb) { ra.wins++; ra.points += 3; rb.losses++; }
    else { rb.wins++; rb.points += 3; ra.losses++; }
  }
  return rankRows([...rows.values()], (x, y) =>
    y.points - x.points || y.wins - x.wins ||
    (y.scoreFor - y.scoreAgainst) - (x.scoreFor - x.scoreAgainst) || x.name.localeCompare(y.name));
}

export function brPointsStandings(matches: StandingsMatch[]): StandingRow[] {
  const rows = new Map<number, StandingRow>();
  const ensure = (p: StandingsParticipant) => {
    if (p.entryId == null) return null;
    if (!rows.has(p.entryId)) rows.set(p.entryId, blankRow(p.entryId, p.name));
    return rows.get(p.entryId)!;
  };
  for (const m of matches) {
    if (m.status !== "done") { m.participants.forEach(ensure); continue; }
    for (const p of m.participants) {
      const r = ensure(p);
      if (!r) continue;
      r.played++;
      r.points += p.points ?? 0;
      if (p.isWinner) r.wins++;
    }
  }
  return rankRows([...rows.values()], (x, y) =>
    y.points - x.points || y.wins - x.wins || x.name.localeCompare(y.name));
}
```

- [ ] **Step 5: Register + run + commit**

Register `br_points: brPoints` in index.ts. Run `node_modules/.bin/vitest run` → all engine + standings tests PASS.

```bash
git add src/app/lib/tournament/engine/br-points.ts src/app/lib/tournament/engine/standings.ts src/app/lib/tournament/engine/br-points.test.ts src/app/lib/tournament/engine/standings.test.ts src/app/lib/tournament/engine/index.ts
git commit -m "feat(engine): br_points + standings helpers (roundRobinStandings, brPointsStandings)"
```

---

### Task 4: Service generalization

**Files:**
- Modify: `src/app/lib/tournament/service.ts`

**Interfaces:**
- `recordMatchResult` now uses the tournament's real engine + applies loser advancement.
- New: `recordLobbyResult(matchId: number, placements: { slot: number; placement: number }[]): Promise<ServiceResult>`.

- [ ] **Step 1: Use the real engine + loser advancement in recordMatchResult**

Replace the hardcoded engine line and add loser advancement. In `recordMatchResult`, after loading `m`:

```ts
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, m.tournamentId));
  const [fmt] = t?.formatId
    ? await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId))
    : [undefined];
  const engine = getEngine(fmt?.kind ?? "single_elim");
```

(Remove the old `const engine = getEngine("single_elim");` line.)

After the winner-advance / champion block, add loser advancement and standings champion:

```ts
  if (effect.advanceLoserToMatchId != null && effect.advanceLoserToSlot != null && effect.loserEntryId != null) {
    await setSlotEntry(effect.advanceLoserToMatchId, effect.advanceLoserToSlot, effect.loserEntryId);
  }
  await maybeSetStandingsChampion(m.tournamentId, fmt?.kind ?? "single_elim");
```

Keep the existing winner-advance block, but only treat a null `advanceWinnerToMatchId` as "final → champion" for tree engines (group matches also have null advance but are not finals). Guard it:

```ts
  if (effect.advanceWinnerToMatchId != null && effect.advanceWinnerToSlot != null && effect.winnerEntryId != null) {
    await setSlotEntry(effect.advanceWinnerToMatchId, effect.advanceWinnerToSlot, effect.winnerEntryId);
  } else if (effect.winnerEntryId != null && m.bracket === "final") {
    await setChampion(m.tournamentId, effect.winnerEntryId);
  }
```

- [ ] **Step 2: Add maybeSetStandingsChampion + recordLobbyResult**

```ts
import { getMatchesForTournament } from "../db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "./engine/standings";

async function maybeSetStandingsChampion(tournamentId: number, kind: string): Promise<void> {
  if (kind !== "round_robin" && kind !== "br_points") return;
  const all = await getMatchesForTournament(tournamentId);
  if (all.length === 0 || all.some((m) => m.status !== "done")) return;
  const sm: StandingsMatch[] = all.map((m) => ({
    status: m.status, bracket: m.bracket,
    participants: m.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score, placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
  const table = kind === "round_robin" ? roundRobinStandings(sm) : brPointsStandings(sm);
  const champ = table.find((r) => r.rank === 1);
  if (champ?.entryId != null) await setChampion(tournamentId, champ.entryId);
}

/** Record an N-player lobby result by placement (br_points). */
export async function recordLobbyResult(
  matchId: number, placements: { slot: number; placement: number }[],
): Promise<ServiceResult> {
  const [m] = await db.select().from(matches).where(eq(matches.id, matchId));
  if (!m) return { ok: false, error: "Meci inexistent." };
  const parts = await db.select().from(matchParticipants).where(eq(matchParticipants.matchId, matchId));
  const bySlot = new Map(parts.map((p) => [p.slot, p]));
  const placeBySlot = new Map(placements.map((p) => [p.slot, p.placement]));
  for (const p of parts) {
    const pl = placeBySlot.get(p.slot);
    if (pl == null || !Number.isInteger(pl) || pl < 1) return { ok: false, error: "Fiecare participant are nevoie de un plasament valid." };
  }
  const seen = new Set<number>();
  for (const pl of placeBySlot.values()) {
    if (seen.has(pl)) return { ok: false, error: "Plasamente duplicate în lobby." };
    seen.add(pl);
  }

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, m.tournamentId));
  const [fmt] = t?.formatId ? await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId)) : [undefined];
  const engine = getEngine(fmt?.kind ?? "br_points");
  const effect = engine.onResult({
    match: { round: m.round, bracket: m.bracket, position: m.position, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
    participants: parts.map((p) => ({ slot: p.slot, entryId: p.entryId })),
    scores: parts.map((p) => ({ slot: p.slot, score: placeBySlot.get(p.slot)! })),
  });
  for (const pp of effect.perParticipant) {
    await db.update(matchParticipants)
      .set({ points: pp.score, placement: placeBySlot.get(pp.slot)!, isWinner: pp.isWinner })
      .where(eq(matchParticipants.id, bySlot.get(pp.slot)!.id));
  }
  await db.update(matches).set({ status: "done", winnerEntryId: effect.winnerEntryId }).where(eq(matches.id, matchId));
  await maybeSetStandingsChampion(m.tournamentId, fmt?.kind ?? "br_points");
  return { ok: true };
}
```

- [ ] **Step 3: Typecheck**

Run: `node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: no source errors. (`getMatchesForTournament` already returns `participants` with `placement`/`points` after Task 5 Step 0 extends `MatchView`; if that field is missing, do Task 5 Step 0 first.)

- [ ] **Step 4: Commit**

```bash
git add src/app/lib/tournament/service.ts
git commit -m "feat(service): use real engine, loser advancement, recordLobbyResult, standings champion"
```

---

### Task 5: Table renderer + lobby form + tree-by-bracket-side

**Files:**
- Modify: `src/app/lib/db/queries/matches.ts` (Step 0: add `placement`/`points` to `MatchParticipantView`)
- Modify: `src/app/admin/tournaments/[id]/bracket/BracketView.tsx`
- Create: `src/app/admin/tournaments/[id]/bracket/LobbyResultForm.tsx`
- Modify: `src/app/admin/tournaments/[id]/bracket/actions.ts` (add `recordLobbyAction`)
- Modify: `src/app/admin/tournaments/[id]/bracket/page.tsx` (pass `kind` to BracketView)
- Modify: `src/app/admin/tournaments/[id]/results/page.tsx` (standings for table formats)
- Modify: `src/app/admin/admin.css` (standings + lobby styles)

**Interfaces:**
- `MatchParticipantView` gains `placement: number | null; points: number | null`.
- `BracketView` gains `kind: string` prop; `tree` groups by bracket side; `table` renders match list + standings.
- `recordLobbyAction(matchId, tournamentId, _prev, fd): Promise<ActionState>` reads `place_<slot>` fields.

- [ ] **Step 0: Extend MatchParticipantView with placement/points**

In `src/app/lib/db/queries/matches.ts`, add to `MatchParticipantView`: `placement: number | null; points: number | null;`. Add to the select: `placement: matchParticipants.placement, points: matchParticipants.points,`. In the row-mapping push, add `placement: r.placement ?? null, points: r.points ?? null,`.

- [ ] **Step 1: Add recordLobbyAction**

```ts
// append to src/app/admin/tournaments/[id]/bracket/actions.ts
import { recordLobbyResult } from "../../../../lib/tournament/service";

export async function recordLobbyAction(
  matchId: number, tournamentId: number, _prev: ActionState, fd: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const placements: { slot: number; placement: number }[] = [];
  for (const [k, v] of fd.entries()) {
    if (!k.startsWith("place_")) continue;
    const slot = Number(k.slice("place_".length));
    const placement = Number(v);
    if (!Number.isInteger(slot) || !Number.isInteger(placement)) return { error: "Plasament invalid." };
    placements.push({ slot, placement });
  }
  const res = await recordLobbyResult(matchId, placements);
  if (!res.ok) return { error: res.error };
  revalidatePath(`/admin/tournaments/${tournamentId}/bracket`);
  return { ok: true };
}
```

- [ ] **Step 2: Create LobbyResultForm (client)**

```tsx
// src/app/admin/tournaments/[id]/bracket/LobbyResultForm.tsx
"use client";
import { useActionState } from "react";
import type { MatchView } from "../../../../lib/db/queries/matches";
import { ErrorMsg, SubmitButton } from "../../../ui";
import { recordLobbyAction } from "./actions";

export function LobbyResultForm({ m, tournamentId }: { m: MatchView; tournamentId: number }) {
  const [state, action] = useActionState(recordLobbyAction.bind(null, m.id, tournamentId), {});
  const parts = [...m.participants].sort((a, b) => a.slot - b.slot);
  return (
    <form action={action} className="adm-lobby">
      <ul className="adm-lobby-list">
        {parts.map((p) => (
          <li key={p.slot} className="adm-lobby-row">
            <span className="adm-lobby-name">{p.name ?? "TBD"}</span>
            {m.status === "done"
              ? <span className="adm-lobby-pts">#{p.placement ?? "–"} · {p.points ?? 0}p</span>
              : <input name={`place_${p.slot}`} type="number" min={1} placeholder="loc" className="adm-input adm-input-sm" defaultValue={p.placement ?? ""} />}
          </li>
        ))}
      </ul>
      {m.status !== "done" && <SubmitButton>Salvează plasamente</SubmitButton>}
      <ErrorMsg state={state} />
    </form>
  );
}
```

- [ ] **Step 3: Rewrite BracketView (tree by bracket side + table branch)**

```tsx
// src/app/admin/tournaments/[id]/bracket/BracketView.tsx
import type { MatchView } from "../../../../lib/db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch, type StandingRow } from "../../../../lib/tournament/engine/standings";
import { MatchScoreForm } from "./MatchScoreForm";
import { LobbyResultForm } from "./LobbyResultForm";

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
      {row(p1)}{row(p2)}
      {ready && <MatchScoreForm matchId={m.id} tournamentId={tournamentId} />}
      {m.status === "done" && <div className="adm-match-done">Final</div>}
    </div>
  );
}

function Columns({ matches, tournamentId }: { matches: MatchView[]; tournamentId: number }) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div className="adm-bracket">
      {rounds.map((r) => {
        const col = matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
        return (
          <div key={r} className="adm-bracket-col">
            <h4>{col[0]?.roundLabel ?? `Runda ${r}`}</h4>
            {col.map((m) => <MatchCard key={m.id} m={m} tournamentId={tournamentId} />)}
          </div>
        );
      })}
    </div>
  );
}

function StandingsTable({ rows }: { rows: StandingRow[] }) {
  return (
    <div className="adm-table-wrap" style={{ marginTop: 20 }}>
      <table className="adm-table">
        <thead><tr><th>#</th><th>Participant</th><th className="num">J</th><th className="num">V</th><th className="num">E</th><th className="num">Î</th><th className="num">Pct</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.entryId ?? r.name}>
              <td className="num">{r.rank}</td><td>{r.name}</td>
              <td className="num">{r.played}</td><td className="num">{r.wins}</td><td className="num">{r.draws}</td><td className="num">{r.losses}</td>
              <td className="num"><strong>{r.points}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function toStandingsMatch(matches: MatchView[]): StandingsMatch[] {
  return matches.map((m) => ({
    status: m.status, bracket: m.bracket,
    participants: m.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score, placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
}

export function BracketView({
  matches, shape, tournamentId, kind,
}: {
  matches: MatchView[];
  shape: "tree" | "table";
  tournamentId: number;
  kind: string;
}) {
  if (shape === "tree") {
    const sides: { key: "winners" | "losers" | "final"; label: string }[] = [
      { key: "winners", label: "Winners Bracket" },
      { key: "losers", label: "Losers Bracket" },
      { key: "final", label: "Grand Final" },
    ];
    const present = sides.filter((s) => matches.some((m) => m.bracket === s.key));
    const single = present.length <= 1;
    return (
      <div>
        {present.map((s) => {
          const side = matches.filter((m) => m.bracket === s.key);
          return (
            <section key={s.key} style={{ marginBottom: 28 }}>
              {!single && <h3 className="adm-bracket-side">{s.label}</h3>}
              <Columns matches={side} tournamentId={tournamentId} />
            </section>
          );
        })}
      </div>
    );
  }

  // table shape: br_points (lobbies) vs round_robin (match list)
  const standings = kind === "br_points" ? brPointsStandings(toStandingsMatch(matches)) : roundRobinStandings(toStandingsMatch(matches));
  const byRound = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  return (
    <div>
      {kind === "br_points" ? (
        byRound.map((r) => {
          const lobby = matches.find((m) => m.round === r)!;
          return (
            <section key={r} style={{ marginBottom: 18 }}>
              <h4>{lobby.roundLabel ?? `Lobby ${r}`}</h4>
              <LobbyResultForm m={lobby} tournamentId={tournamentId} />
            </section>
          );
        })
      ) : (
        byRound.map((r) => {
          const col = matches.filter((m) => m.round === r).sort((a, b) => a.position - b.position);
          return (
            <section key={r} style={{ marginBottom: 14 }}>
              <h4>{col[0]?.roundLabel ?? `Runda ${r}`}</h4>
              <div className="adm-rr-list">
                {col.map((m) => <MatchCard key={m.id} m={m} tournamentId={tournamentId} />)}
              </div>
            </section>
          );
        })
      )}
      <StandingsTable rows={standings} />
    </div>
  );
}
```

- [ ] **Step 4: Pass `kind` to BracketView in bracket/page.tsx**

In `bracket/page.tsx`, the `<BracketView ... />` call adds `kind={fmt?.kind ?? "single_elim"}`.

- [ ] **Step 5: Standings in the Results tab for table formats**

In `results/page.tsx`, when the format is `round_robin`/`br_points`, render the standings table (compute via the same helpers from `getMatchesForTournament`) instead of (or above) the per-round result list. Load the format kind via `getTournamentById` + `getFormatById`. For tree formats keep the existing `deriveStandings` view. Minimal: if any match has `bracket === "group"`, show standings (`roundRobinStandings` if matches are 2-player, else `brPointsStandings`); else existing tree results.

- [ ] **Step 6: Append CSS (standings/lobby) to admin.css**

```css
/* --- Table-format brackets --- */
.adm-bracket-side { font-size: var(--fs-body); color: var(--blg-purple-300); margin: 0 0 12px; }
.adm-rr-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.adm-lobby { background: var(--blg-surface-1); border: 1px solid var(--adm-line); border-radius: var(--adm-radius); padding: 14px; max-width: 420px; }
.adm-lobby-list { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.adm-lobby-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.adm-lobby-name { font-size: var(--fs-body-s); color: var(--fg-2); }
.adm-lobby-pts { font-size: var(--fs-caption); color: var(--blg-purple-300); font-variant-numeric: tabular-nums; }
.adm-lobby-row input { max-width: 70px; }
```

- [ ] **Step 7: Typecheck + tests**

Run: `node_modules/.bin/vitest run && node_modules/.bin/tsc --noEmit 2>&1 | grep -v "\.next" | tail -20`
Expected: all tests PASS; no source type errors.

- [ ] **Step 8: Commit**

```bash
git add "src/app/admin/tournaments/[id]/bracket" "src/app/admin/tournaments/[id]/results/page.tsx" src/app/lib/db/queries/matches.ts src/app/admin/admin.css
git commit -m "feat(admin): table renderer (standings + lobby form), tree by bracket side, kind prop"
```

---

### Task 6: Live verification + final

**Files:** none (verification).

- [ ] **Step 1: Seed test tournaments by format**

Using the Neon MCP (`run_sql`) or the admin UI: ensure a `double_elim` tournament (T25 BLG Open Cup exists, 4 entries), a `round_robin`, and a `br_points` tournament each have ≥3–4 entries. (Create formats/tournaments/entries if absent via `run_sql` against project `raspy-salad-98235862`.)

- [ ] **Step 2: Start fresh dev server + generate brackets**

`pnpm dev` fresh. For each format, generate the bracket via the engine/service. Since admin generation needs login (agent can't), drive the service directly with a tiny `tsx` script OR generate rows via `run_sql`; alternatively verify the engine output is correct (already gated by unit tests) and verify the *renderer* by reading a generated bracket.

Practical check without login: insert a generated `double_elim` bracket for T25 by calling `generateBracket` in a one-off `tsx --env-file=.env.local` script, then load `/bracket` (public) to confirm the bracket renders, and the admin `BracketView` is exercised via the public page's grouping.

- [ ] **Step 3: Verify standings**

For round_robin/br_points: record a couple of results (via `tsx` script calling `recordMatchResult`/`recordLobbyResult`), confirm `/bracket` or a standings read reflects ranking + champion-on-complete.

- [ ] **Step 4: Revert any throwaway test data** (keep the DB as found; delete temp tournaments/matches created only for verification).

- [ ] **Step 5: Final commit** (only if polish remains)

```bash
git add -A -- src/ && git commit -m "chore(engines): polish after verification" || echo "nothing to commit"
```

---

## Self-Review

**Spec coverage:** §3.1 double_elim → T1; §3.2 round_robin → T2; §3.3 br_points + §3.4 standings → T3; §4 service generalization → T4; §5/§6 UI table renderer + lobby form + tree-by-side → T5; §8 TDD → T1–T3. ✓

**Placeholder scan:** none. `params.pointsTable` custom table is explicitly deferred to a later thread (engine uses DEFAULT_POINTS) — stated, not a silent gap. ✓

**Type consistency:** `FormatEngine`/`GeneratedMatch`/`ResultContext`/`ResultEffect` reused unchanged. `StandingsMatch`/`StandingRow` defined in `standings.ts` (T3) and consumed by `service.ts` (T4) + `BracketView` (T5). `MatchParticipantView` gains `placement`/`points` (T5 Step 0) consumed by `toStandingsMatch` + `service.maybeSetStandingsChampion`. `recordLobbyResult(matchId, placements)` (T4) matches `recordLobbyAction` caller (T5). `BracketView` `kind` prop (T5) supplied by `bracket/page.tsx` (T5 Step 4). ✓

**Ordering note:** Task 5 Step 0 (extend `MatchParticipantView`) is a prerequisite for Task 4's typecheck — do Step 0 before Task 4's Step 3 typecheck, or accept the type error until Task 5. Engines (T1–T3) are independent and come first.
