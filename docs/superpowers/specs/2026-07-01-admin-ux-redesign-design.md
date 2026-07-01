# Admin UX redesign

**Date:** 2026-07-01
**Project:** blghub
**Scope:** Admin interface only: `src/app/admin/**` and `src/app/admin/admin.css`.

## Goal

Make the Admin dashboard clearer and more comfortable to operate, especially for tournament management and live update workflows, while preserving all existing routes, Server Actions, data reads, forms, and permissions.

## UX direction

The Admin should feel like an operations tool, not a marketing page. It needs a calm dark interface, fewer decorative gradients, stronger hierarchy, clear action placement, and responsive layouts that remain usable on mobile.

## Requirements

- Preserve all current Admin functionality.
- Add a visible navigation path back to Home (`/`) from the Admin shell.
- Make `/admin` a practical operations overview with clear quick actions and tournament-focused sections.
- Make `/admin/tournaments` easier to scan by exposing the next operational actions: setup, participants, bracket, live, results.
- Make the tournament workspace header and tabs clearer, compact, and mobile-friendly.
- Improve tables, forms, buttons, empty states, badges, search, and destructive actions without changing action behavior.
- Reduce overstated texture, glows, and visual clutter.
- Keep Romanian UI copy.
- Keep Next.js App Router patterns from this project: Server Components for route pages, client components only for interactivity, `Link` for navigation.

## Design

Admin keeps its existing split between server-rendered route pages and small client widgets. The main redesign is a CSS and composition pass:

- Shell: quieter background, compact sidebar/topbar, stronger active navigation, Home button, better mobile wrapping.
- Dashboard: a new operations layout with primary tournament actions, metric strip, active tournament table, and a compact live/update panel.
- Tournaments list: action links become explicit operation shortcuts, not hidden text links.
- Workspace: title/header becomes easier to scan, tabs behave like operation steps, and the back navigation remains obvious.
- Responsive: tables keep desktop behavior, but small screens use horizontal overflow, flexible headers, full-width buttons, and readable spacing.

## Verification

- Run TypeScript/checking commands available in the project.
- Run lint if the project configuration supports it.
- Build or run the app if feasible.
- Start the dev server and inspect Admin pages when authentication permits; otherwise verify unauthenticated redirect and static rendering/build.

## Addendum: bracket-first participant placement

Approved on 2026-07-01 after UX review.

The Admin flow should no longer make manual seeding feel like a separate required page. Tournament operation should center on the Bracket tab:

- The Participants route can remain available internally for compatibility, but it should not be a primary workspace tab.
- The Bracket tab should generate the bracket structure first.
- For tree brackets, first-round slots should be editable from the Bracket tab.
- Admin can place participants manually into slots or randomize the bracket.
- The old seeding language should be replaced in the main UX with clearer Romanian copy: "Așezare participanți" / "Sloturi bracket".
- Existing score entry, live, results, ranking, and route behavior must remain intact.
