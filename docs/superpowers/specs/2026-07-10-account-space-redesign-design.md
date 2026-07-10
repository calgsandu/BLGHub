# BLG Hub account space redesign

## Decision

Rebuild the complete `/cont` area as a player workspace while preserving every existing capability. The selected direction is a hybrid of player identity and operational control: the player's identity and competitive signal lead the experience, while urgent actions, tournaments, teams, notifications, connections, and settings remain immediately reachable.

Two alternatives were rejected:

- A pure operations dashboard would make the page efficient but generic and would underuse BLG's competitive identity.
- A pure player dossier would create a stronger showcase but bury check-in, invitations, and team-management work.

## Scope

The redesign covers:

- `/cont`: player overview and action center.
- `/cont/echipe`: invitations and team collection.
- `/cont/echipe/new`: team creation.
- `/cont/echipe/[id]`: roster and tournament management.
- `/cont/avatar`: avatar customization.
- `/cont/setari`: profile, security, Discord, and FACEIT settings.
- Shared account navigation, page headers, loading states, responsive behavior, and feedback states.

No backend contract, query, server action, authentication flow, or OAuth behavior changes are required. Existing actions and data remain the source of truth.

## Visual direction

Keep the approved BLG CRT/arcade world, but move away from a stack of terminal modules. The new account workspace should feel like a live competition console built around one recognizable player:

- Violet phosphor remains the primary signal color; amber, red, green, Discord, and FACEIT colors stay semantic only.
- Large Chakra Petch display type carries identity and key metrics. Body copy remains compact and readable. Mono type is reserved for statuses, IDs, metadata, and controls.
- The layout uses asymmetric editorial grids, cut corners, fine tactical rules, scan texture, focused glow, and clearly distinct surfaces.
- The player avatar and current competitive status create a persistent visual anchor.
- Avoid glassmorphism, decorative gradients, repeated equal cards, generic SaaS tabs, excessive pills, and long explanatory copy.

## Shared account shell

`/cont/layout.tsx` will provide a persistent account workspace shell after it ensures the player row exists.

The shell contains:

- A compact account command bar with a back link to BLG Hub, current area label, optional admin access, and logout.
- Primary account navigation: Overview, Teams, Avatar, Settings.
- Desktop: horizontal command navigation anchored near the top of the account workspace.
- Mobile: compact top identity context plus a fixed bottom navigation sized for thumb reach and safe-area insets.
- Active route styling derived from the current pathname in a small client navigation component.

The shell must not duplicate the global site navigation. It should read as an inner product workspace nested inside BLG Hub.

## Overview page

The overview has four levels of priority:

1. Critical action rail: open check-ins, team invitations, and OAuth feedback. These remain the first interactive items and use semantic urgency.
2. Player command header: avatar, name, BLG ID, membership date, FACEIT level/ELO, country, Discord status, recent form, and a direct avatar-edit action.
3. Competitive snapshot: BLG points, tournaments, trophies, matches, and win rate. Metrics form one composed scoreboard rather than five unrelated cards.
4. Operational grid: current tournaments and teams receive the largest areas. Notifications and CS2 stats occupy supporting panels. Empty states retain their current actions.

Profile, security, and connected accounts move out of the overview into Settings. The overview may show connection health as compact status only when it helps explain missing data.

## Teams area

The team index uses a proper workspace header with invitation count and a prominent New Team action. Invitations appear as an action queue above the team collection. Team cards become varied-width roster panels with identity, player stack, captain role, average ELO, tournament participation, and wins.

The new-team page is a focused creation flow inside the shared shell. It keeps name, optional tag, and optional logo URL. A live team-badge preview will reflect name and tag input, while submission continues to use the existing server action.

The team detail page is organized around a team masthead and two working zones:

- Roster command: members, roles, FACEIT data, Discord verification, invitation form, and captain-only removal actions.
- Campaign history: tournaments played and victories, with the existing public tournament links.

Captain-only actions must remain visually clear without suggesting permission to non-captains.

## Avatar area

The avatar editor remains functionally identical but is rebuilt as a studio:

- Large sticky preview stage with player identity context.
- Clearly grouped customization controls with stronger selected states.
- Randomize and reset remain secondary actions.
- Save status remains visible near a sticky primary action.
- On mobile, the preview becomes a compact upper stage and controls become a single scroll sequence.

## Settings area

Create `/cont/setari` and move the existing profile, password, Discord, and FACEIT management there. The page uses a left-side section index on desktop and stacked sections on mobile:

- Identity: display name, email, phone, Discord text field.
- Connections: Discord and FACEIT link/unlink controls and FACEIT detail.
- Security: password change form.

OAuth query-string feedback continues to surface near Connections. The profile and security forms keep existing validation and pending/success/error behavior.

## States and accessibility

- Critical action banners, success/error messages, invitation states, pending buttons, read/unread notifications, empty teams, empty tournaments, and missing FACEIT data all receive designed states.
- Focus indicators remain high contrast and are never replaced by glow alone.
- All motion has a `prefers-reduced-motion` fallback.
- Mobile reference width is 390px. Fixed navigation respects `env(safe-area-inset-bottom)` and does not cover content.
- Desktop content is constrained to a readable workspace width and does not turn into equal card columns on wide screens.
- Heading order, labels, button names, and links remain semantic.

## Component boundaries

- `AccountShell` / `AccountNav`: shared layout and route-aware navigation.
- `AccountPageHeader`: consistent page title, context, and action slot.
- Overview-specific player masthead, action rail, scoreboard, tournament panel, team panel, notifications panel, and FACEIT panel.
- Existing mutation components (`ProfileForm`, `SecurityForm`, `ConnectionsCard`, `FaceitCard`, `InviteForm`, `AvatarEditor`) retain their action logic and receive structural/class updates only where needed.
- `TeamCreateForm`: client boundary for live badge preview and the existing server action.

Server Components continue to fetch account data. Client Components remain limited to route-aware navigation, live form preview, and existing interactive forms.

## Verification

- Add behavior tests for route-aware account navigation and any extracted pure presentation helpers.
- Preserve existing OAuth-link tests.
- Run the relevant Vitest suite, ESLint, and a production Next.js build.
- Visually verify overview, teams, new team, team detail, avatar, and settings at desktop and 390px widths, including browser console errors and fixed mobile navigation overlap.

