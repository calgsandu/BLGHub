# Mobile Coverflow Carousels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On mobile (`<=760px`), turn the Hero games fan and the team flip-grid into curved 3D coverflow carousels; desktop unchanged.

**Architecture:** A pure transform function + a client scroll hook decorate native scroll-snap rows. Two homepage components (`GamesStage`, `TeamReveal`) consume the shared engine. Desktop layouts are gated behind the existing `>=760px` styles and stay identical.

**Tech Stack:** Next.js (this repo's fork — read `node_modules/next/dist/docs/` before writing component code), React client components, Vitest, plain CSS in `globals.css`.

## Global Constraints

- This is NOT stock Next.js — read the relevant guide in `node_modules/next/dist/docs/` before writing any component/page code (per `AGENTS.md`).
- Test runner: `pnpm test` (`vitest run`). Tests colocate next to source as `*.test.ts`.
- No changes to behavior or styling at width `>= 760px`.
- No new roster data fields; team data = `{ id, handle, name, role, game, initials, accent }`.
- Respect `prefers-reduced-motion: reduce` → fall back to flat snap-scroll, no 3D/sheen.

---

### Task 1: Pure coverflow transform function

**Files:**
- Create: `src/app/lib/coverflow.ts`
- Test: `src/app/lib/coverflow.test.ts`

**Interfaces:**
- Produces: `coverflowTransform(distance: number): { scale: number; rotateY: number; translateZ: number; opacity: number }` and `coverflowCss(t): string` returning a CSS `transform` string.
- `distance`: signed, normalized offset from center (0 = centered, ±1 ≈ one card away).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { coverflowTransform } from "./coverflow";

describe("coverflowTransform", () => {
  it("centers cleanly at distance 0", () => {
    const t = coverflowTransform(0);
    expect(t.scale).toBeCloseTo(1);
    expect(t.rotateY).toBeCloseTo(0);
    expect(t.translateZ).toBeCloseTo(0);
    expect(t.opacity).toBeCloseTo(1);
  });
  it("rotates inward with sign of distance", () => {
    expect(coverflowTransform(1).rotateY).toBeLessThan(0);
    expect(coverflowTransform(-1).rotateY).toBeGreaterThan(0);
  });
  it("shrinks and dims monotonically with |distance|", () => {
    const near = coverflowTransform(0.5);
    const far = coverflowTransform(1.5);
    expect(far.scale).toBeLessThan(near.scale);
    expect(far.opacity).toBeLessThan(near.opacity);
    expect(Math.abs(far.rotateY)).toBeGreaterThan(Math.abs(near.rotateY));
  });
  it("clamps opacity and scale to sane floors", () => {
    const t = coverflowTransform(5);
    expect(t.opacity).toBeGreaterThanOrEqual(0.25);
    expect(t.scale).toBeGreaterThanOrEqual(0.6);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test src/app/lib/coverflow.test.ts`
Expected: FAIL — `coverflowTransform is not a function`.

- [ ] **Step 3: Write minimal implementation**

```ts
export type CoverflowTransform = {
  scale: number;
  rotateY: number;
  translateZ: number;
  opacity: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// distance: signed, normalized (0 centered, ±1 ≈ one card away).
export function coverflowTransform(distance: number): CoverflowTransform {
  const a = Math.abs(distance);
  const sign = distance === 0 ? 0 : distance > 0 ? 1 : -1;
  return {
    scale: clamp(1 - a * 0.16, 0.6, 1),
    rotateY: -sign * clamp(a * 38, 0, 52),
    translateZ: -clamp(a * 90, 0, 220),
    opacity: clamp(1 - a * 0.42, 0.25, 1),
  };
}

export function coverflowCss(t: CoverflowTransform): string {
  return `translateZ(${t.translateZ}px) rotateY(${t.rotateY}deg) scale(${t.scale})`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test src/app/lib/coverflow.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app/lib/coverflow.ts src/app/lib/coverflow.test.ts
git commit -m "feat(coverflow): pure transform fn + css helper"
```

---

### Task 2: useCoverflow scroll hook

**Files:**
- Create: `src/app/lib/useCoverflow.ts`

**Interfaces:**
- Consumes: `coverflowTransform`, `coverflowCss` from Task 1.
- Produces: `useCoverflow(ref: RefObject<HTMLElement | null>, opts?: { enabled?: boolean }): void`.
  Decorates direct children of `ref.current`: sets each child's `transform` and a `--cf` CSS var (signed normalized distance). No-op when disabled or reduced-motion.

- [ ] **Step 1: Write the hook**

```ts
"use client";
import { useEffect, type RefObject } from "react";
import { coverflowTransform, coverflowCss } from "./coverflow";

export function useCoverflow(
  ref: RefObject<HTMLElement | null>,
  opts: { enabled?: boolean } = {},
): void {
  const enabled = opts.enabled ?? true;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const kids = () => Array.from(root.children) as HTMLElement[];

    if (!enabled || reduced) {
      for (const el of kids()) {
        el.style.transform = "";
        el.style.removeProperty("--cf");
        el.style.opacity = "";
      }
      return;
    }

    let raf = 0;
    const apply = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      for (const el of kids()) {
        const r = el.getBoundingClientRect();
        const elCenter = r.left + r.width / 2;
        const distance = (elCenter - center) / r.width;
        const t = coverflowTransform(distance);
        el.style.transform = coverflowCss(t);
        el.style.opacity = String(t.opacity);
        el.style.setProperty("--cf", String(Math.max(0, 1 - Math.abs(distance))));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, enabled]);
}
```

- [ ] **Step 2: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: no errors from `useCoverflow.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/app/lib/useCoverflow.ts
git commit -m "feat(coverflow): useCoverflow scroll-decorate hook"
```

---

### Task 3: GamesStage — Hero games coverflow on mobile

**Files:**
- Create: `src/app/components/GamesStage.tsx`
- Modify: `src/app/components/Hero.tsx` (replace the `.card-stage` block)
- Modify: `src/app/globals.css` (`@media (max-width:760px)` `.card-stage` rules)

**Interfaces:**
- Consumes: `useCoverflow` (Task 2), existing `GameCard`, existing `GameView`/`getGamesMap`, `HOME_LINEUP`, `LAYOUT`.
- Produces: client component `GamesStage({ games }: { games: { id: string; game: GameView; cfg: { tx:number; ty:number; rot:number; z:number } }[] })`. Renders desktop fan markup (unchanged classes) AND a mobile coverflow row of the same `GameCard`s; CSS shows one per breakpoint.

- [ ] **Step 1: Create GamesStage**

```tsx
"use client";
import { useRef } from "react";
import { useCoverflow } from "../lib/useCoverflow";
import { GameCard } from "./GameCard";
import type { GameView } from "../lib/db/transforms";

type Cfg = { tx: number; ty: number; rot: number; z: number };
type Item = { id: string; game: GameView; cfg: Cfg };

export function GamesStage({ games }: { games: Item[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  useCoverflow(trackRef);
  return (
    <div className="card-stage">
      {/* desktop fan — unchanged */}
      <div className="stack-inner stack-desktop">
        {games.map(({ id, game, cfg }) => (
          <GameCard key={id} game={game} tx={cfg.tx} ty={cfg.ty} rot={cfg.rot} z={cfg.z} />
        ))}
      </div>
      {/* mobile coverflow */}
      <div className="stack-inner stack-mobile" ref={trackRef}>
        {games.map(({ id, game, cfg }) => (
          <GameCard key={id} game={game} tx={cfg.tx} ty={cfg.ty} rot={cfg.rot} z={cfg.z} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Wire Hero to GamesStage**

In `src/app/components/Hero.tsx`, replace the `<div className="card-stage">…</div>` block with a build of the items array passed to `<GamesStage>`:

```tsx
import { GamesStage } from "./GamesStage";
// ...inside Hero, after GAMES resolved:
const items = HOME_LINEUP.map((id, i) => {
  const cfg = LAYOUT[i];
  const game = GAMES[id];
  return game && cfg ? { id, game, cfg } : null;
}).filter(Boolean) as { id: string; game: typeof GAMES[string]; cfg: typeof LAYOUT[number] }[];
// replace the old <div className="card-stage">… with:
// <GamesStage games={items} />
```

- [ ] **Step 3: CSS — show fan on desktop, coverflow on mobile**

In `globals.css`, base rules (outside media query): `.stack-mobile { display: none; }` and `.stack-desktop { display: block; }` (or keep `.stack-inner` defaults on `.stack-desktop`). Inside `@media (max-width:760px)` replace the existing `.card-stage .stack-inner` block so it targets `.stack-mobile`, and add:

```css
.card-stage { perspective: 1200px; }
.stack-desktop { display: none; }
.stack-mobile {
  display: flex;
  gap: 18px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding: 24px calc(50% - 89px) 28px; /* center first/last card; card width 178 */
  transform-style: preserve-3d;
}
.stack-mobile::-webkit-scrollbar { display: none; }
.stack-mobile .game-card {
  position: static !important;
  width: 178px; height: 256px;
  flex: 0 0 auto;
  scroll-snap-align: center;
  transition: transform 120ms linear, opacity 120ms linear;
  will-change: transform, opacity;
}
.stack-mobile .game-card:hover { transform: none; }
```

Keep the existing `@media (max-width:760px)` `.card-stage { height:auto; ... }` reset but point old `.stack-inner` selectors at `.stack-mobile`. Ensure the desktop fan rules at top of file still apply via `.stack-desktop`.

- [ ] **Step 4: Verify build + typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/components/GamesStage.tsx src/app/components/Hero.tsx src/app/globals.css
git commit -m "feat(hero): mobile games coverflow via GamesStage"
```

---

### Task 4: Team coverflow + premium card effects

**Files:**
- Modify: `src/app/components/TeamReveal.tsx`
- Modify: `src/app/globals.css` (`.team-grid`/`.flip-*` + mobile block)

**Interfaces:**
- Consumes: `useCoverflow` (Task 2), existing `TEAM`/`Player`.
- Produces: `TeamReveal` renders desktop grid (unchanged) + mobile coverflow track; mobile tap on a non-centered card scrolls it to center, tap on centered card flips. Front gets holographic sheen + animated accent border; back gets role badge + game chip + accent bars.

- [ ] **Step 1: Update TeamReveal for mobile coverflow + center-tap-to-flip**

```tsx
"use client";
import { useRef, useState, type CSSProperties } from "react";
import { TEAM, type Player } from "../lib/team";
import { useCoverflow } from "../lib/useCoverflow";

function PlayerCard({ p }: { p: Player }) {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef<HTMLButtonElement | null>(null);
  const style = { "--accent": p.accent } as CSSProperties & Record<string, string>;

  const onClick = () => {
    const el = ref.current;
    // On mobile coverflow, a non-centered card centers itself instead of flipping.
    if (el && window.matchMedia("(max-width: 760px)").matches) {
      const cf = Number(getComputedStyle(el).getPropertyValue("--cf") || "1");
      if (cf < 0.75) {
        el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        return;
      }
    }
    setFlipped((f) => !f);
  };

  return (
    <button
      ref={ref}
      type="button"
      className="flip-card"
      data-flipped={flipped}
      aria-pressed={flipped}
      aria-label={`${p.handle} — ${p.role}, ${p.game}`}
      onClick={onClick}
      style={style}
    >
      <div className="flip-inner">
        <div className="flip-face flip-front">
          <div className="holo-sheen" aria-hidden />
          <span className="flip-game">{p.game}</span>
          <span className="flip-mark">{p.initials}</span>
          <span className="flip-role">{p.role}</span>
          <span className="flip-hint">Tap pentru reveal</span>
        </div>
        <div className="flip-face flip-back">
          <span className="flip-avatar">{p.initials}</span>
          <span className="flip-handle">{p.handle}</span>
          <span className="flip-name">{p.name}</span>
          <span className="flip-meta">
            <span className="flip-tag">{p.role}</span>
            <span className="flip-tag ghost">{p.game}</span>
          </span>
          <span className="flip-bars" aria-hidden>
            <i style={{ "--w": "82%" } as CSSProperties} />
            <i style={{ "--w": "64%" } as CSSProperties} />
            <i style={{ "--w": "91%" } as CSSProperties} />
          </span>
        </div>
      </div>
    </button>
  );
}

export function TeamReveal({ limit }: { limit?: number }) {
  const list = limit ? TEAM.slice(0, limit) : TEAM;
  const trackRef = useRef<HTMLDivElement | null>(null);
  useCoverflow(trackRef);
  return (
    <div className="team-grid" ref={trackRef}>
      {list.map((p) => (
        <PlayerCard key={p.id} p={p} />
      ))}
    </div>
  );
}
```

- [ ] **Step 2: CSS — sheen, animated border, stat bars, mobile coverflow**

Add to `globals.css` (sheen + border + bars apply all breakpoints; coverflow layout only mobile):

```css
.flip-front { position: relative; }
.holo-sheen {
  position: absolute; inset: 0; pointer-events: none; border-radius: 16px;
  background: linear-gradient(115deg, transparent 30%,
    color-mix(in srgb, var(--accent) 35%, #fff) 47%,
    transparent 64%);
  background-size: 250% 250%;
  mix-blend-mode: screen;
  opacity: calc(0.15 + 0.6 * var(--cf, 0.4));
  transition: opacity 160ms linear;
  animation: holo-pan 5.5s ease-in-out infinite;
}
@keyframes holo-pan { 0%,100% { background-position: 0% 0%; } 50% { background-position: 100% 100%; } }
.flip-card::before {
  content: ""; position: absolute; inset: -1.5px; border-radius: 18px; z-index: -1;
  background: conic-gradient(from var(--cf-angle, 0deg),
    var(--accent), transparent 40%, var(--accent) 75%, transparent);
  opacity: calc(0.2 + 0.8 * var(--cf, 0.4));
  animation: border-spin 6s linear infinite;
}
@keyframes border-spin { to { --cf-angle: 360deg; } }
@property --cf-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
.flip-card { position: relative; }
.flip-bars { display: flex; flex-direction: column; gap: 5px; margin-top: 8px; width: 100%; }
.flip-bars i {
  height: 4px; border-radius: 2px; width: var(--w, 50%);
  background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 30%, transparent));
  animation: bar-grow 700ms var(--ease-out) both;
}
@keyframes bar-grow { from { width: 0; } }
@media (prefers-reduced-motion: reduce) {
  .holo-sheen, .flip-card::before, .flip-bars i { animation: none; }
}
@media (max-width: 760px) {
  .team-grid {
    display: flex; grid-template-columns: none;
    overflow-x: auto; scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch; scrollbar-width: none;
    gap: 18px; padding: 16px calc(50% - 90px) 20px;
    perspective: 1200px; transform-style: preserve-3d;
  }
  .team-grid::-webkit-scrollbar { display: none; }
  .flip-card {
    flex: 0 0 180px; width: 180px; scroll-snap-align: center;
    transition: transform 120ms linear, opacity 120ms linear;
    will-change: transform, opacity;
  }
}
```

Note: the `560px` rule `.team-grid { grid-template-columns: repeat(2,1fr) }` is overridden by the `760px` flex rule (later + flex) — verify the `760px` block sits after the `560px` one or raise specificity; if not, move the mobile team-grid rule below.

- [ ] **Step 3: Typecheck**

Run: `pnpm exec tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/components/TeamReveal.tsx src/app/globals.css
git commit -m "feat(team): mobile coverflow + holo sheen, animated border, stat back"
```

---

### Task 5: Visual verification (mobile + desktop unchanged)

**Files:** none (verification only).

- [ ] **Step 1: Start dev server** (`preview_start`), open homepage.
- [ ] **Step 2:** Resize to 390px width. Screenshot Hero — confirm center game card upright/large, neighbors angled & dimmed, swipe rotates through.
- [ ] **Step 3:** Screenshot "Echipa BLG Hub" — confirm coverflow, sheen on center card, animated accent border, tap side card centers it, tap center flips to stat-back.
- [ ] **Step 4:** Check console/logs for errors.
- [ ] **Step 5:** Resize to 1280px — confirm desktop fan + 4-col flip grid look identical to before.
- [ ] **Step 6:** Run `pnpm test` and `pnpm exec tsc --noEmit` — all green.

---

## Self-Review

- Spec coverage: shared engine (T1/T2), games coverflow (T3), team coverflow + sheen/border/stat-back (T4), reduced-motion fallback (T2 hook + CSS guards), a11y center-tap/keyboard (T4), testing (T1 unit + T5 visual). ✔
- Placeholder scan: all steps contain real code/commands. ✔
- Type consistency: `coverflowTransform`/`coverflowCss` signatures match across T1→T2; `useCoverflow(ref)` used identically in T3/T4. ✔
- Parallax intentionally omitted (dropped in brainstorming). ✔
