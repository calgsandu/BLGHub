# Discord Community Section — Design

**Date:** 2026-06-28
**Status:** Approved

## Goal

Add a dedicated "Comunitate" block on the homepage promoting the BLG Hub Discord
server. Static call-to-action only — no live data, no widget, no new route.

## Decisions

- **Format:** Homepage section block (between `BlogStrip` and `Newsletter`), in the
  existing `ls-section` rhythm. Not a separate page.
- **Data:** Static CTA. No Discord widget / live member counts.
- **Invite:** `https://discord.gg/bDWcyB7h6` (permanent invite).

## Components

### `src/app/lib/discord.ts`
Single config source. Exports:
- `DISCORD_INVITE` — invite URL (empty string disables the block).
- `DISCORD_GUILD_ID` — `1363987351717679170` (kept for future live-widget work).

### `src/app/components/DiscordCTA.tsx`
Server component, presentational, zero client JS / deps. Returns `null` when
`DISCORD_INVITE` is empty (same guard pattern as `Partners`).

Layout: `ls-section` → `ls-head` (eyebrow "Comunitate" + `ls-title` + `ls-sub`) →
`dc-card` (two-column, mirroring `news-card`):
- Left: 3 perk lines — find teammates / first to hear about tournaments / talk to
  staff & players.
- Right: large CTA anchor with inline Discord logo SVG, "Intră pe Discord →",
  `target="_blank" rel="noreferrer"`, Discord blurple `#5865F2`.

## CSS

New `dc-*` classes appended to `globals.css`, reusing existing tokens
(`--bg-2`, `--border-divider`, `--fg-*`). One new literal color: Discord blurple.
Responsive collapse to single column at the same breakpoints as `news-card`.

## Wiring

`src/app/page.tsx`: insert `<DiscordCTA />` between `<BlogStrip />` and `<Newsletter />`.

## Out of scope

Live widget, member counts, dedicated `/discord` route, nav link, DB, client JS.
