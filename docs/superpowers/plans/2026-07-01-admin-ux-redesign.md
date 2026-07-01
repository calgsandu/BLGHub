# Admin UX Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Admin UX so tournament operations and live updates are clearer, faster to scan, and usable on mobile.

**Architecture:** Keep existing Next.js App Router routes and Server Actions. Improve composition in Admin server pages and client navigation widgets, then replace the visual system in `admin.css` with a calmer operations-focused layout.

**Tech Stack:** Next.js 16.2.6 App Router, React 19.2.4, Tailwind 4 global CSS, Drizzle reads/actions already present.

## Global Constraints

- Preserve all current Admin functionality and permissions.
- Keep Romanian UI copy.
- Do not add dependencies.
- Do not rewrite public pages.
- Every Admin Server Action remains protected by existing `requireAdmin()` calls.
- Use `Link` for Admin navigation and keep route pages as Server Components unless interactivity requires a client component.

---

### Task 1: Admin shell and navigation

**Files:**
- Modify: `src/app/admin/layout.tsx`
- Modify: `src/app/admin/AdminNav.tsx`
- Modify: `src/app/admin/admin.css`

**Interfaces:**
- Consumes: `AdminNav`, `CommandPalette`, `LogoutButton`, existing command index.
- Produces: Admin shell with Home navigation, clearer sidebar, responsive topbar.

- [ ] Add a Home link in the sidebar footer.
- [ ] Add mobile-friendly grouping and reduced clutter in `AdminNav`.
- [ ] Update shell/topbar/sidebar CSS for a calmer operations UI.
- [ ] Verify `/admin` still gates through `requireAdmin()`.

### Task 2: Dashboard operations overview

**Files:**
- Modify: `src/app/admin/page.tsx`
- Modify: `src/app/admin/admin.css`

**Interfaces:**
- Consumes: existing `getGames`, `getFormats`, `getPlayers`, `getTeams`, `getActiveTournaments`, `getPastTournaments`.
- Produces: tournament-first dashboard with quick actions and live/update panel.

- [ ] Replace generic stats-first layout with an operations header.
- [ ] Keep count metrics, but make them secondary and scan-friendly.
- [ ] Surface active tournaments with direct links to workspace, participants, bracket, live, and results.
- [ ] Add an update/live panel using existing active tournament data.

### Task 3: Tournament list and workspace UX

**Files:**
- Modify: `src/app/admin/tournaments/page.tsx`
- Modify: `src/app/admin/tournaments/[id]/layout.tsx`
- Modify: `src/app/admin/tournaments/[id]/WorkspaceTabs.tsx`
- Modify: `src/app/admin/admin.css`

**Interfaces:**
- Consumes: existing tournament rows, workspace params, tabs.
- Produces: clearer tournament operations flow without route changes.

- [ ] Add direct operation links in the tournament table.
- [ ] Make workspace header compact and informative.
- [ ] Convert tabs into clearer operation steps.
- [ ] Preserve all existing route hrefs.

### Task 4: Shared UI polish and responsive behavior

**Files:**
- Modify: `src/app/admin/ui.tsx`
- Modify: `src/app/admin/TableSearch.tsx`
- Modify: `src/app/admin/admin.css`

**Interfaces:**
- Consumes: existing form helpers, search widget, table classes.
- Produces: more usable forms, buttons, empty states, search and destructive confirmations.

- [ ] Remove inline layout styles where useful and replace with admin classes.
- [ ] Improve mobile layout for page headers, forms, tables, tabs, and action rows.
- [ ] Keep loading, error, and delete confirmation behavior intact.

### Task 5: Verification

**Files:**
- No planned code files.

**Interfaces:**
- Consumes: modified Admin UI.
- Produces: verification evidence.

- [ ] Run `pnpm lint`.
- [ ] Run `pnpm test` if lint passes or after fixing lint issues.
- [ ] Run `pnpm build` if environment variables allow it; otherwise record the blocker.
- [ ] Start `pnpm dev` and inspect Admin redirect or authenticated UI where feasible.

### Addendum Task 6: Bracket-first participant placement

**Files:**
- Modify: `src/app/lib/tournament/workspace.ts`
- Modify: `src/app/lib/tournament/workspace.test.ts`
- Modify: `src/app/lib/tournament/service.ts`
- Modify: `src/app/admin/tournaments/[id]/bracket/actions.ts`
- Modify: `src/app/admin/tournaments/[id]/bracket/page.tsx`
- Modify: `src/app/admin/tournaments/[id]/bracket/BracketView.tsx`
- Modify: `src/app/admin/tournaments/[id]/WorkspaceTabs.tsx`
- Modify: `src/app/admin/admin.css`

**Goal:** Make the Bracket tab the place where admins create empty bracket slots, place participants manually, or randomize the bracket.

- [ ] Add pure helpers for slot assignment validation/random ordering.
- [ ] Add failing tests for duplicate slot assignments and deterministic random assignment shape.
- [ ] Add service functions to generate an empty tree bracket, assign one first-round slot, and randomize first-round slots.
- [ ] Add Server Actions for empty generation, manual slot assignment, and randomization.
- [ ] Update Bracket UI copy and remove Participants from primary workspace tabs.
- [ ] Verify existing scoring tests still pass.
