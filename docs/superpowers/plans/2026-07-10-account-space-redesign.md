# BLG Hub Account Space Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the complete authenticated `/cont` space as a cohesive player workspace without changing its existing data, authentication, OAuth, team, avatar, or security behavior.

**Architecture:** Keep server data loading in existing App Router page components and add one shared server layout with a small route-aware client navigation. Move profile, connections, and security to a new settings route; keep existing mutation components and server actions. Use one `aw-` CSS namespace for the new workspace and retain legacy classes only inside existing leaf controls while they are restyled.

**Tech Stack:** Next.js 16.2.6 App Router, React 19.2.4, TypeScript 5, Tailwind CSS 4 global CSS, Lucide React, Vitest 4.

## Global Constraints

- Preserve every backend contract, query, server action, auth flow, and OAuth behavior.
- Keep violet phosphor as the primary signal color and reserve other colors for semantics.
- Keep Chakra Petch for display text, IBM Plex Sans for body text, JetBrains Mono for data, and Silkscreen for tiny accents.
- Avoid glassmorphism, decorative gradient text, repeated equal cards, generic SaaS tabs, excessive pills, and long copy.
- Mobile reference width is 390px; fixed navigation must respect `env(safe-area-inset-bottom)`.
- Preserve high-contrast focus states and `prefers-reduced-motion` fallbacks.
- Read the relevant files in `node_modules/next/dist/docs/` before editing Next.js code.

---

### Task 1: Shared account route model and shell

**Files:**
- Create: `src/app/cont/account-navigation.ts`
- Create: `src/app/cont/account-navigation.test.ts`
- Create: `src/app/cont/AccountNav.tsx`
- Create: `src/app/cont/AccountPageHeader.tsx`
- Modify: `src/app/cont/layout.tsx`

**Interfaces:**
- Produces: `ACCOUNT_NAV_ITEMS`, `AccountNavKey`, `getAccountNavKey(pathname: string): AccountNavKey`, `AccountNav`, and `AccountPageHeader`.
- Consumes: existing `requireUser`, `createOrLinkPlayer`, `isAdminEmail`, and `LogoutButton`.

- [ ] **Step 1: Write the failing route behavior test**

```ts
import { describe, expect, it } from "vitest";
import { getAccountNavKey } from "./account-navigation";

describe("getAccountNavKey", () => {
  it.each([
    ["/cont", "overview"],
    ["/cont/echipe", "teams"],
    ["/cont/echipe/12", "teams"],
    ["/cont/avatar", "avatar"],
    ["/cont/setari", "settings"],
  ])("maps %s to %s", (pathname, expected) => {
    expect(getAccountNavKey(pathname)).toBe(expected);
  });
});
```

- [ ] **Step 2: Run `pnpm test src/app/cont/account-navigation.test.ts` and confirm failure because the module does not exist.**
- [ ] **Step 3: Implement the pure route map, route-aware client nav, reusable page header, and server shell.**
- [ ] **Step 4: Run the focused test and confirm it passes.**
- [ ] **Step 5: Run ESLint for the five task files.**

### Task 2: Overview command center

**Files:**
- Modify: `src/app/cont/page.tsx`
- Modify: `src/app/cont/NotificationsPanel.tsx`
- Modify: `src/app/cont/FaceitStatsCard.tsx`

**Interfaces:**
- Consumes: existing account query results, `AccountPageHeader`, `BlgAvatar`, `CountUp`, `RateRing`, `WinLossStrip`, and `TeamBadge`.
- Produces: the new player masthead, urgent action rail, scoreboard, tournament/team command panels, activity feed, and FACEIT panel.

- [ ] **Step 1: Extend `account-navigation.test.ts` with a source-level regression asserting `/cont/page.tsx` no longer embeds profile/security/connection mutation components.**
- [ ] **Step 2: Run the focused test and confirm it fails against the current overview.**
- [ ] **Step 3: Recompose the page using `aw-hero`, `aw-scoreboard`, `aw-command-grid`, `aw-panel`, and `aw-action-rail` structures while preserving every link and empty state.**
- [ ] **Step 4: Update notification and FACEIT markup to accept the new panel context without changing behavior.**
- [ ] **Step 5: Run the focused test and OAuth link tests.**

### Task 3: Dedicated settings route

**Files:**
- Create: `src/app/cont/setari/page.tsx`
- Modify: `src/app/cont/ProfileForm.tsx`
- Modify: `src/app/cont/SecurityForm.tsx`
- Modify: `src/app/cont/ConnectionsCard.tsx`
- Modify: `src/app/cont/FaceitCard.tsx`

**Interfaces:**
- Consumes: existing profile/security/OAuth mutation components and the existing OAuth query-status vocabulary.
- Produces: `/cont/setari` with `#identitate`, `#conexiuni`, and `#securitate` sections.

- [ ] **Step 1: Add a source regression test that settings imports all three mutation components and native OAuth anchors remain present.**
- [ ] **Step 2: Run it and confirm failure because `/cont/setari/page.tsx` is absent.**
- [ ] **Step 3: Build the server settings page, fetching only the current user/player and rendering OAuth feedback beside connections.**
- [ ] **Step 4: Restructure existing forms with `aw-settings-*` classes while preserving field names, validation, pending states, and actions.**
- [ ] **Step 5: Run settings and OAuth tests.**

### Task 4: Teams workspace

**Files:**
- Modify: `src/app/cont/echipe/page.tsx`
- Create: `src/app/cont/echipe/new/TeamCreateForm.tsx`
- Modify: `src/app/cont/echipe/new/page.tsx`
- Modify: `src/app/cont/echipe/[id]/page.tsx`
- Modify: `src/app/cont/echipe/[id]/InviteForm.tsx`

**Interfaces:**
- Consumes: existing team queries/actions, `AccountPageHeader`, `TeamBadge`, and `BlgAvatar`.
- Produces: a redesigned team index, creation flow with local preview, and team command detail.

- [ ] **Step 1: Write a source test asserting the client create form keeps `name`, `tag`, and `logoUrl` field names and imports the existing `createTeam` action.**
- [ ] **Step 2: Run it and confirm failure because `TeamCreateForm.tsx` is absent.**
- [ ] **Step 3: Implement `TeamCreateForm` with `useActionState`, local name/tag/logo preview state, and the unchanged action contract.**
- [ ] **Step 4: Recompose team index/detail pages and invitation UI inside the shared shell without changing query or action calls.**
- [ ] **Step 5: Run focused tests and lint the team files.**

### Task 5: Avatar studio and loading state

**Files:**
- Modify: `src/app/cont/avatar/page.tsx`
- Modify: `src/app/cont/AvatarEditor.tsx`
- Modify: `src/app/cont/loading.tsx`

**Interfaces:**
- Consumes: existing avatar normalization/options and `saveAvatarConfig` action.
- Produces: avatar studio markup with unchanged radio names/values and random/reset/save behavior.

- [ ] **Step 1: Add a source test asserting the editor retains all fields derived from `AVATAR_OPTIONS` and the existing save action.**
- [ ] **Step 2: Run it and confirm the test's new studio contract fails.**
- [ ] **Step 3: Recompose preview, option groups, and sticky save area using the account workspace namespace.**
- [ ] **Step 4: Replace the generic loading state with an account-shell-aware skeleton.**
- [ ] **Step 5: Run the focused test and lint avatar files.**

### Task 6: Cohesive visual system and responsive behavior

**Files:**
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: all `aw-` markup from Tasks 1–5.
- Produces: desktop and mobile workspace layout, fixed mobile navigation, focus states, empty/error/success states, and reduced-motion rules.

- [ ] **Step 1: Add source assertions for the 390px breakpoint, safe-area bottom padding, and reduced-motion account selectors.**
- [ ] **Step 2: Run the test and confirm it fails before the new CSS exists.**
- [ ] **Step 3: Add the account workspace CSS after the legacy account block so `aw-` styles own specificity without deleting unrelated styles.**
- [ ] **Step 4: Ensure desktop uses asymmetric grids and mobile collapses all content without horizontal overflow or covered bottom content.**
- [ ] **Step 5: Run focused tests and `pnpm lint`.**

### Task 7: Production and visual verification

**Files:**
- Verify all files changed in Tasks 1–6.

**Interfaces:**
- Consumes: completed account workspace.
- Produces: evidence that the implementation works across code, build, and browser layers.

- [ ] **Step 1: Run `pnpm test` and record the exact pass/fail count.**
- [ ] **Step 2: Run `pnpm lint` and resolve account-related errors without touching unrelated user work.**
- [ ] **Step 3: Run `pnpm build` and confirm exit code 0.**
- [ ] **Step 4: Start the development server and inspect `/cont`, `/cont/echipe`, `/cont/echipe/new`, `/cont/echipe/[id]`, `/cont/avatar`, and `/cont/setari` at desktop and 390px when authentication data permits.**
- [ ] **Step 5: Inspect browser console output and verify keyboard focus, fixed-nav overlap, overflow, reduced-motion fallback, and all mutation controls.**
- [ ] **Step 6: Review `git diff` to ensure unrelated dirty-worktree changes remain untouched.**

