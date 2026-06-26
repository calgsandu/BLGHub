# Mobile Redesign — Coverflow Carousels (Games + Team)

Date: 2026-06-26
Status: Approved design
Scope: blghub homepage, mobile only (`@media (max-width: 760px)`)

## Goal

On mobile, replace the two flat layouts on the homepage with a curved 3D
**coverflow** carousel so cards no longer sit "drept":

1. **Hero games fan** — currently collapses to a flat horizontal scroll strip.
2. **"Echipa BLG Hub" team cards** — currently a 2-col flip grid; too plain.

Desktop is **not** touched. The existing desktop fan (`Hero.tsx` `LAYOUT`) and
the desktop flip grid keep their exact current behavior and styling.

## Non-goals

- No changes at >= 760px width.
- No new player photos / roster data changes (team data has only initials +
  accent + role + game).
- No parallax-on-device-tilt.

## Architecture

### Shared coverflow engine (one unit, reused twice)

- `src/app/lib/coverflow.ts` — pure function
  `coverflowTransform(distance: number): { scale, rotateY, translateZ, opacity }`.
  `distance` is the signed offset of a card from the container's horizontal
  center, normalized so ~1.0 == one card-width away. Center (0) → upright,
  full scale, opacity 1. Neighbors → rotated inward on Y, scaled down, pushed
  back on Z, dimmed. Pure → unit-testable.
- `src/app/lib/useCoverflow.ts` — client hook `useCoverflow(containerRef)`.
  On `scroll` (throttled with `requestAnimationFrame`) it measures each child's
  center vs the container center, calls `coverflowTransform`, and writes the
  result onto each child (a `--cf` CSS var in `-1..0..+1` plus the computed
  transform). Recomputes on `resize`. No-ops when `prefers-reduced-motion` is
  set or when above the mobile breakpoint.

Both carousels are native horizontal **scroll-snap** containers (real momentum
scrolling, works on iOS Safari). JS only *decorates* the snap with transforms —
no scroll-driven-CSS timeline (avoids iOS support gaps).

### Games coverflow (Hero)

- `Hero` stays a server component and fetches the games map as today.
- It passes the resolved game list + per-card config into a responsive client
  component `GamesStage` (`src/app/components/GamesStage.tsx`).
  - `>= 760px`: render the current CSS fan, untouched (same markup/classes).
  - `< 760px`: render a scroll-snap row of the existing `GameCard`s, decorated
    by `useCoverflow`.
- `GameCard` poster/tint/label markup is reused; only the wrapper transform
  source changes on mobile.

### Team coverflow (TeamReveal)

- `TeamReveal` (already a client component) renders:
  - `>= 760px`: current grid + simple flip (unchanged).
  - `< 760px`: scroll-snap coverflow decorated by `useCoverflow`.
- Tap behavior on mobile:
  - Tap the **centered** card → flip (existing reveal).
  - Tap a **side** card → scroll it to center (`scrollIntoView`), do not flip.
- Visual upgrades (mobile + carried into front face):
  - **Holographic sheen**: iridescent gradient sweep overlay whose intensity is
    driven by `--cf` (brightest at center).
  - **Animated accent border**: flowing gradient in the player's `accent`; center
    card vivid, side cards dimmed.
  - **Stat-back**: flip back shows role badge + game chip + animated accent bars
    instead of plain text lines.

## Accessibility & reduced motion

- `prefers-reduced-motion: reduce` → fall back to today's flat snap-scroll, no 3D
  rotation or animated sheen.
- Side cards remain focusable; flip works via keyboard (Enter/Space on the
  existing `<button>`).
- Tap targets >= 44px.

## Testing

- Unit: `coverflowTransform()` — center returns identity-ish (scale 1, rotateY 0,
  opacity 1); increasing `|distance|` monotonically decreases scale & opacity and
  increases `|rotateY|`; sign of `rotateY` follows sign of distance.
- Visual: preview at 390px width — screenshot games carousel and team carousel,
  confirm center-upright / sides-angled, sheen, and flip. Confirm desktop (>=760)
  visually unchanged.

## Files

- New: `src/app/lib/coverflow.ts`, `src/app/lib/useCoverflow.ts`,
  `src/app/components/GamesStage.tsx`, `coverflow.test.ts` (location per repo
  test convention).
- Edit: `src/app/components/Hero.tsx`, `src/app/components/TeamReveal.tsx`,
  `src/app/globals.css` (mobile block only).
- Desktop styling/markup: unchanged.
