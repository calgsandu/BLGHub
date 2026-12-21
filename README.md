# BLG Hub

Esports tournament platform for Moldova. Players register with their team, check in, follow brackets and live matches, and climb the rankings.

**Live:** [blghub.md](https://blghub.md)

## What it does

- Tournaments for CS2, EA FC 26, UFC and Clash Royale, with registrations, invite links, check-in and waitlists
- Brackets and live match pages
- Player profiles and rankings powered by the FACEIT API, with FACEIT and Discord account linking
- Teams, rosters and player accounts
- Admin panel for tournaments, formats, games, teams, players, partners and the blog
- Blog with RSS feed, newsletter with double opt-in, transactional emails
- SEO: sitemap, structured data, `llms.txt`, IndexNow

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Database | Neon Postgres, Drizzle ORM |
| Auth | Neon Auth |
| Integrations | FACEIT Data API and OAuth, Discord OAuth |
| Email | Resend, React Email |
| Media | Cloudinary |
| Styling | Tailwind CSS v4 |
| Testing | Vitest |
| Hosting | Netlify |

## Getting started

```bash
cp .env.example .env.local   # fill in the required values
pnpm install
pnpm db:migrate
pnpm dev
```

All environment variables are documented in `.env.example`.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm test` | Run the test suite |
| `pnpm db:generate` | Generate a migration from the schema |
| `pnpm db:migrate` | Apply migrations |
| `pnpm email:dev` | Preview email templates |
| `pnpm seo:indexnow` | Submit URLs to IndexNow |
