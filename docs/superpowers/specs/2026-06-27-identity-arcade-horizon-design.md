# BLG Hub — Identity Redesign: "Arcade Horizon"

Date: 2026-06-27
Status: Approved (design), pending implementation plan
Scope: **Project 1 of 2.** This spec covers the public-site visual identity only.
Admin panel UX overhaul is Project 2 and gets its own spec.

## Problem

The current public site is technically complete but feels generic and "AI-made":
heavy on long text, JetBrains Mono used everywhere (41 occurrences in `globals.css`,
9 in `admin.css`), a flat single-purple palette, and little personality. The owner
wants a redesign with soul — loud, memorable, arcade-flavored — that ties into the
established BLG Hub brand seen on Instagram (@blghub.md).

## Brand anchor (extracted from Instagram)

The existing brand, observed from the IG feed, is the source of truth:

- **Black + royal purple** dominate every poster.
- **Gold/yellow** is the real accent — used for "TURNEUL", prize tiers ("1st 3000 lei"),
  highlights. This is the brand's energy color, NOT teal/green.
- Logo **BLG HUB**: heavy, blocky wordmark, white with a purple glow; tagline
  "ESPORTS IN MOLDOVA".
- Street/gritty energy: graffiti lettering, brush strokes, character renders, textures.
- Red appears only for urgency/LIVE; magenta/orange appear rarely on specific cups.

## Direction: "Arcade Horizon"

Loud retro-arcade, recolored onto the real brand. Premium/cinematic base (a synthwave
"horizon" structure) carrying the brand's black + purple + gold, with a nod to the
gritty street energy of the IG posters. Local energy is implicit (no folkloric motifs).

### Typography

Three fonts. Drop Anton and JetBrains Mono.

| Role | Font | Usage |
|------|------|-------|
| Display / wordmark | **Archivo Black** | Hero brand, big section titles, numbers-as-headline. Matches the chunky IG logo. ALL CAPS allowed here. |
| Technical / labels / scores | **Chakra Petch** (600/700) | Replaces JetBrains Mono everywhere: tags, scores, leaderboard points, stat labels, timestamps, handles. `font-variant-numeric: tabular-nums` for aligned digits. |
| Body | **Bricolage Grotesque** | Paragraphs, UI text, buttons. Unchanged from current. Sentence case. |

Rule: ALL CAPS only on display + tags (with letter-spacing). Everything else sentence case.

Because Archivo Black is ~30% wider than Anton, the display size scale
(`--fs-display-*`) must be re-tuned down so hero/section titles don't overflow on
mobile. This is a deliberate pass, not a 1:1 swap.

### Palette (locked, from brand)

| Token | Hex | Role |
|-------|-----|------|
| black | `#0A0A0B` / `#0a0512` | page base |
| purple-deep | `#2a0a52` | section backgrounds |
| purple-royal | `#3d1063` | surfaces, posters |
| purple-electric | `#7b2cff` | glow, borders, links |
| purple-light | `#b47aff` | secondary text on dark, sub-labels |
| **gold** | `#FFD23F` | **primary actions + prizes** (buttons, "1st", highlights) |
| gold-deep | `#F2960F` | gold gradients, hover |
| red | `#FF3D5A` | **LIVE only** |
| magenta / orange | `#ff3d9a` / `#ff8a1f` | rare accents (specific cups, graffiti) — used sparingly |

Discipline: **gold = the action/prize color** (this is what gives the brand its
energy). Green/teal are removed entirely. Red is reserved for LIVE state. Most of
these already exist in `globals.css`; the work is re-anchoring action color from
purple/green to gold and adding the gold ramp.

### Signature motif: "Horizon"

A recurring visual identity element, used deliberately (not on every surface):

- **Perspective grid** that fades to a horizon (mask gradient), in electric purple.
  Used in the hero and as a divider between major sections.
- **Gold sun-gradient disc** as the signature element — hero, 404, empty states,
  footer. Reads as "prize/sun".
- Fine **scanline** texture + purple glow on key surfaces (hero, featured cards),
  dosed — not global.
- Optional **graffiti/brush** accent for one or two loud moments (e.g. a section
  eyebrow), echoing the IG posters. Used once or twice, not as a system.

### Motion (loud but dosed)

- Hero grid drifts slowly.
- Short glitch on hover for key titles/buttons.
- Count-up animation on scores/leaderboard numbers.
- Scroll-reveal on major sections.
- All motion respects `prefers-reduced-motion: reduce` (disabled/instant).

### Copy

Rewrite the actual content, not just layout: shorter, punchier, esports tone. Long
paragraphs collapse to title + one line + a visual (icon / number / badge). Romanian,
matching the IG voice ("ÎNSCRIE-TE", "TURNEE", "PRIZE POOL").

## Architecture & approach

Token-driven first, then a per-component presentation pass. No business-logic changes —
this is presentation only (markup, CSS, copy).

### 1. Central tokens (`src/app/globals.css`)

The font and color systems are already centralized as CSS custom properties, so most
of the change propagates automatically:

- `--font-mono: var(--font-jbm), …` → `var(--font-chakra), …` (flips all 41 `.mono`
  / `font-family: var(--font-mono)` usages at once). Keep `.mono` class name to avoid
  churn; it now means "technical label", not literally monospace.
- `--font-display: var(--font-anton), …` → `var(--font-archivo), …`.
- Add gold ramp tokens; re-point action/button tokens from purple/green to gold.
- Re-tune `--fs-display-*` scale for Archivo Black's wider metrics.
- Add new utility layers: `.horizon-grid`, `.sun-disc`, `.scanlines`, glow helpers,
  and `@keyframes` for grid drift / glitch / count-up, all gated behind
  `prefers-reduced-motion`.

### 2. Font wiring (`src/app/layout.tsx`)

Replace `next/font/google` imports: remove `Anton`, `JetBrains_Mono`; add
`Archivo_Black` (weight 400) and `Chakra_Petch` (weights 600, 700); keep
`Bricolage_Grotesque`. Update the `<html>` className variables accordingly
(`--font-archivo`, `--font-chakra`, `--font-body-ui`).

### 3. Per-component presentation pass

Home (`src/app/page.tsx` + components): `Hero`, `GamesStage`, `GameCard`,
`LiveStrip`, `Leaderboard`, `PlayerRanking`, `FaceitRanking`, `Tournaments`,
`Bracket`, `Winners`, `TeamReveal`, `Partners`, `BlogStrip`, `Newsletter`,
`SiteNav`, `SiteFooter`, `Logo`.

Routes: `blog` (+ `[slug]`), `turnee`, `clasament`, `bracket`, `echipa`, `contact`,
`live`, `autentificare`, `inregistrare`, `contul-meu`.

Each component gets: motif/color/typography applied via tokens + new utilities,
density/hierarchy cleanup (less text per line), and copy rewrite where it has prose.
`live/live.css` already has 0 mono usages — light touch.

### 4. Out of scope (Project 2)

`src/app/admin/**` and `admin.css` (9 mono usages) are the admin UX overhaul —
separate spec, separate plan. The shared token changes in `globals.css` will visually
touch admin (it builds on the same brand tokens), so the admin pass must verify it
still reads correctly, but no admin redesign happens in Project 1.

## Testing & verification

- `pnpm test` (vitest) must stay green — these are presentation changes; existing
  pure-logic tests (coverflow, ranking, transforms, engines) should be unaffected.
- `pnpm build` / typecheck must pass.
- Manual/preview verification per major page: hero, leaderboard, tournaments, live,
  auth, blog. Check `prefers-reduced-motion` disables motion. Check mobile widths for
  display-title overflow (Archivo Black is wide).
- Visual smoke vs. the IG palette: purple + gold reads as on-brand; no stray
  green/teal remains; red only on LIVE.

## Risks / notes

- Archivo Black width can overflow large headings on mobile — the display scale
  re-tune is mandatory, not optional.
- Gold-on-dark contrast for text must meet AA; use gold for fills/accents and reserve
  text legibility checks for any gold text on dark.
- Motion dosage: "loud" must not become "noisy". Glitch/grid-drift are accents, not
  ambient everywhere.
- This is a large component surface; the implementation plan should sequence it as
  tokens → fonts → home → routes, in reviewable chunks.
