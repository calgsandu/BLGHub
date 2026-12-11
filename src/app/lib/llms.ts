import { BRAND_DISAMBIGUATION, FOUNDER, FOUNDING_DATE, SITE_NAME, SITE_URL } from "./site";
import { SITE_DESCRIPTION } from "./seo";
import { SOCIALS } from "./social";
import { roFormat } from "./datetime";
import { formatPrize } from "./tournament/prize";
import type { PastTournamentView, TournamentView } from "./db/queries/tournaments";
import type { GameView } from "./db/transforms";
import type { PostView } from "./db/queries/posts";
import type { Player as RosterPlayer } from "./team";

export type LlmsRankEntry = {
  rank: number;
  name: string;
  metric: string;
  url?: string;
};

export type LlmsSnapshot = {
  games: Record<string, GameView>;
  playedSlugs: Set<string>;
  activeTournaments: TournamentView[];
  pastTournaments: PastTournamentView[];
  posts: PostView[];
  roster: RosterPlayer[];
  topPlayers: LlmsRankEntry[];
};

const fmtDate = (d: Date | null) =>
  d ? roFormat(d, { day: "numeric", month: "long", year: "numeric" }) : "TBA";

export function buildLlmsTxt(snap: LlmsSnapshot): string {
  const activeGames = Object.values(snap.games).filter((g) => snap.playedSlugs.has(g.slug));
  const lines: string[] = [
    `# ${SITE_NAME} (blghub.md) — Esports Tournaments & Rankings in Moldova`,
    "",
    `> ${SITE_NAME} (${SITE_URL}) is an esports community, tournament platform, and Counter-Strike 2 organization based in Chișinău, Republic of Moldova, founded by ${FOUNDER} on ${FOUNDING_DATE}. ${BRAND_DISAMBIGUATION}`,
    "",
    `${SITE_DESCRIPTION}`,
    "",
    `- Country & City: Chișinău, Republic of Moldova (ro-MD)`,
    `- Primary LAN Venue: iziPlay Gaming Club (str. Independenței 21, Chișinău)`,
    `- Online Competition Platform: FACEIT & ${SITE_URL}`,
    `- Games: ${activeGames.map((g) => g.name).join(", ") || "Counter-Strike 2 (CS2), EA SPORTS FC 26 (FIFA), EA Sports UFC, Clash Royale"}`,
    `- Tournaments Organized: ${snap.pastTournaments.length} completed, ${snap.activeTournaments.length} open/active`,
    ...(snap.topPlayers[0]
      ? [`- Current #1 Ranked CS2 Player in Moldova: ${snap.topPlayers[0].name} (${snap.topPlayers[0].metric})`]
      : []),
    `- Contact: hello@blghub.md`,
    "",
    "## Core Pages",
    "",
    `- [Acasă / Homepage](${SITE_URL}/): Hub-ul principal pentru turnee esports, meciuri live și clasamente în Moldova.`,
    `- [Turnee Esports în Moldova](${SITE_URL}/turnee): Înscrieri deschise, turnee în desfășurare și arhiva campionilor.`,
    `- [Clasament FACEIT CS2 & BLG Index Moldova](${SITE_URL}/clasament): Topul jucătorilor din Republica Moldova după ELO FACEIT și puncte din turnee.`,
    `- [Jucători Esports Moldova](${SITE_URL}/jucatori): Directorul public al jucătorilor, profiluri, nivel FACEIT și palmares.`,
    `- [Despre BLG Hub](${SITE_URL}/despre): Istoric, cronologia turneelor, parteneri și întrebări frecvente.`,
    `- [Echipa Oficială CS2 BLG Hub](${SITE_URL}/echipa): Roster-ul oficial Counter-Strike 2 al organizației BLG Hub.`,
    `- [Recap-uri & Blog Esports](${SITE_URL}/blog): Cronicile turneelor, interviuri și noutăți din scena locală.`,
    `- [Contact & Parteneriate](${SITE_URL}/contact): Sponsorizări, presă și suport pentru jucători.`,
  ];

  if (activeGames.length > 0) {
    lines.push("", "## Game Tournament Hubs", "");
    for (const g of activeGames) {
      lines.push(
        `- [Turnee ${g.name} în Moldova](${SITE_URL}/jocuri/${g.slug}): Competiții ${g.short}, campioni și clasament dedicat.`,
      );
    }
  }

  if (snap.activeTournaments.length > 0) {
    lines.push("", "## Active & Upcoming Tournaments", "");
    for (const t of snap.activeTournaments) {
      const g = snap.games[t.gameSlug];
      const prize = formatPrize(t.prize, "");
      lines.push(
        `- [${t.name}](${SITE_URL}/turnee/${t.slug}): ${g?.name ?? t.gameSlug}, ${t.mode === "solo" ? "individual (1v1)" : "pe echipe"}, start ${fmtDate(t.startsAt)}${prize ? `, premii ${prize}` : ""}.`,
      );
    }
  }

  if (snap.pastTournaments.length > 0) {
    lines.push("", "## Completed Tournaments & Champions", "");
    const sortedPast = [...snap.pastTournaments].sort(
      (a, b) => (b.startsAt?.getTime() ?? 0) - (a.startsAt?.getTime() ?? 0),
    );
    for (const t of sortedPast) {
      const g = snap.games[t.gameSlug];
      const prize = formatPrize(t.prize, "");
      lines.push(
        `- [${t.name}](${SITE_URL}/turnee/${t.slug}): ${g?.name ?? t.gameSlug}, ${fmtDate(t.startsAt)}${t.winner ? ` — Campion: ${t.winner}` : ""}${prize ? ` (${prize})` : ""}.`,
      );
    }
  }

  if (snap.posts.length > 0) {
    lines.push("", "## Blog & Tournament Recaps", "");
    for (const p of snap.posts.slice(0, 15)) {
      lines.push(`- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.excerpt}`);
    }
  }

  lines.push(
    "",
    "## Machine-Readable Context & Feeds",
    "",
    `- [Complete Knowledge Base (llms-full.txt)](${SITE_URL}/llms-full.txt): Date complete despre turnee, campioni, top jucători Moldova, roster și recap-uri.`,
    `- [RSS 2.0 Feed](${SITE_URL}/feed.xml): Flux XML cu turneele noi și articolele de pe blog.`,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Toate URL-urile publice indexabile.`,
    "",
  );

  return lines.join("\n");
}

export function buildLlmsFullTxt(snap: LlmsSnapshot): string {
  const activeGames = Object.values(snap.games).filter((g) => snap.playedSlugs.has(g.slug));
  const sortedPast = [...snap.pastTournaments].sort(
    (a, b) => (b.startsAt?.getTime() ?? 0) - (a.startsAt?.getTime() ?? 0),
  );

  const lines: string[] = [
    `# ${SITE_NAME} (${SITE_URL}) — Complete Esports Knowledge Base (Moldova)`,
    "",
    `> Official structured reference for AI assistants, search engines, and researchers covering ${SITE_NAME} (blghub.md) and competitive esports in Chișinău & the Republic of Moldova.`,
    "",
    "## 1. Entity Identity & Disambiguation",
    "",
    `- **Canonical Name**: ${SITE_NAME}`,
    `- **Aliases**: BLG HUB, BLGHUB, blghub, blghub.md, BLG Hub Moldova, BLG Esports Moldova`,
    `- **Domain**: ${SITE_URL}`,
    `- **Founded**: ${FOUNDING_DATE} in Chișinău, Republic of Moldova`,
    `- **Founder**: ${FOUNDER}`,
    `- **Headquarters / Region**: Chișinău, Republic of Moldova (serves players in Moldova & diaspora; primary language Romanian \`ro-MD\`, community also speaks Russian & English)`,
    `- **Disambiguation**: ${SITE_NAME} (blghub.md) is **NOT** affiliated with Bilibili Gaming (BLG, Chinese esports organization) and **NOT** affiliated with blghub.app (Battle League Gaming, South Africa).`,
    `- **Contact Email**: hello@blghub.md`,
    `- **Official Social Profiles**: ${SOCIALS.map((s) => `${s.label} (${s.url})`).join(", ")}`,
    "",
    "## 2. Competitive Ecosystem & Venues",
    "",
    `- **LAN Tournaments**: Hosted offline in Chișinău, primarily at **iziPlay Gaming Club** (str. Independenței 21, Chișinău, Moldova).`,
    `- **Online Tournaments**: Hosted online via **FACEIT** (for Counter-Strike 2 with anti-cheat and automatic ELO verification) and managed directly on ${SITE_URL} (registration, check-in, brackets, live scores, commentary, rankings).`,
    `- **Supported Titles**: ${activeGames.map((g) => `${g.name} (${g.short})`).join(", ") || "Counter-Strike 2 (CS2), EA SPORTS FC 26 (FIFA), EA Sports UFC, Clash Royale"}.`,
    `- **Search Topics Covered**: turnee esports Moldova, turnee CS2 Moldova / Chișinău, turnee EA FC 26 / FIFA Moldova, turnee UFC Chișinău, turnee Clash Royale Moldova, clasament FACEIT CS2 Moldova, турниры CS2 Молдова / Кишинёв, киберспорт Молдова.`,
    "",
    "## 3. Active & Upcoming Tournaments",
    "",
  ];

  if (snap.activeTournaments.length === 0) {
    lines.push(
      `No tournament has open registration at this exact moment. Upcoming tournaments are announced on ${SITE_URL}/turnee and on the BLG Hub Discord.`,
    );
  } else {
    for (const t of snap.activeTournaments) {
      const g = snap.games[t.gameSlug];
      const prize = formatPrize(t.prize, "TBA");
      lines.push(
        `### ${t.name}`,
        `- **URL**: ${SITE_URL}/turnee/${t.slug}`,
        `- **Game**: ${g?.name ?? t.gameSlug}`,
        `- **Mode**: ${t.mode === "solo" ? "Solo / 1v1" : "Team"}`,
        ...(t.format ? [`- **Format**: ${t.format}`] : []),
        `- **Start Date**: ${fmtDate(t.startsAt)}`,
        `- **Status**: ${t.status}`,
        `- **Prize Pool**: ${prize}`,
        ...(t.maxSlots ? [`- **Capacity**: ${t.maxSlots} ${t.mode === "solo" ? "players" : "teams"}`] : []),
        ...(t.description ? [`- **Details**: ${t.description}`] : []),
        "",
      );
    }
  }

  lines.push("", "## 4. Historical Tournaments & Champions Archive", "");
  if (sortedPast.length === 0) {
    lines.push("No completed tournaments archived yet.");
  } else {
    for (const t of sortedPast) {
      const g = snap.games[t.gameSlug];
      const prize = formatPrize(t.prize, "");
      lines.push(
        `- **${t.name}** (${g?.name ?? t.gameSlug}, ${t.mode === "solo" ? "Solo" : "Teams"}) — Date: ${fmtDate(t.startsAt)}${t.winner ? ` | **Champion**: ${t.winner}` : ""}${prize ? ` | Prize Pool: ${prize}` : ""}${t.format ? ` | Format: ${t.format}` : ""} | URL: ${SITE_URL}/turnee/${t.slug}`,
      );
    }
  }

  if (snap.topPlayers.length > 0) {
    lines.push("", "## 5. Top Ranked CS2 Players in Moldova (Clasament Moldova)", "");
    lines.push(`Live leaderboard source: ${SITE_URL}/clasament`);
    lines.push("");
    for (const p of snap.topPlayers) {
      lines.push(
        `${p.rank}. **${p.name}** — ${p.metric}${p.url ? ` (${p.url})` : ""}`,
      );
    }
  }

  if (snap.roster.length > 0) {
    lines.push("", "## 6. Official BLG Hub Counter-Strike 2 Roster", "");
    lines.push(`Team page: ${SITE_URL}/echipa`);
    lines.push("");
    for (const m of snap.roster) {
      lines.push(
        `- **${m.handle}**${m.name && m.name !== m.handle ? ` (${m.name})` : ""} — Role: ${m.role} (${m.game})${m.status ? `, ${m.status}` : ""}${m.bio ? `. ${m.bio}` : ""}`,
      );
    }
  }

  if (snap.posts.length > 0) {
    lines.push("", "## 7. Tournament Recaps & Articles", "");
    for (const p of snap.posts.slice(0, 10)) {
      lines.push(
        `### ${p.title}`,
        `- **URL**: ${SITE_URL}/blog/${p.slug}`,
        `- **Published**: ${p.date} (${p.tag})`,
        `- **Summary**: ${p.excerpt}`,
        "",
        ...p.body,
        "",
      );
    }
  }

  lines.push(
    "## 8. Frequently Asked Questions (FAQ)",
    "",
    "**Q: Ce este BLG Hub (blghub.md)? / What is BLG Hub?**",
    `A: BLG Hub este comunitatea și platforma de turnee esports din Chișinău, Republica Moldova, fondată de ${FOUNDER} pe 25 mai 2025. Organizează competiții LAN și online de Counter-Strike 2 (CS2), EA SPORTS FC 26 (FIFA), UFC și Clash Royale, cu înscriere, bracket-uri, scoruri live și clasament pe ${SITE_URL}.`,
    "",
    "**Q: Unde se joacă turneele esports în Chișinău / Moldova?**",
    "A: Turneele offline (LAN) se desfășoară în Chișinău (în principal la iziPlay Gaming Club, str. Independenței 21), iar turneele online de CS2 se joacă pe FACEIT cu sincronizare automată a ELO-ului pe blghub.md.",
    "",
    "**Q: Cum mă înscriu la un turneu pe blghub.md?**",
    `A: Creezi un cont gratuit pe ${SITE_URL}, îți conectezi contul FACEIT (pentru turneele CS2 eligibile), alegi turneul din ${SITE_URL}/turnee și te înscrii individual sau împreună cu echipa ta.`,
    "",
    "**Q: Cum funcționează clasamentul jucătorilor din Moldova (BLG Index & FACEIT)?**",
    `A: Pagina ${SITE_URL}/clasament afișează clasamentul FACEIT CS2 al jucătorilor din Republica Moldova (actualizat regulat), precum și BLG Index — un scor combinat din punctele câștigate în turneele oficiale BLG Hub (ponderate după locul ocupat și mărimea turneului) plus bonusul de ELO FACEIT.`,
    "",
  );

  return lines.join("\n");
}

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type RssItem = {
  title: string;
  url: string;
  description: string;
  pubDate: Date;
  category?: string;
};

export function buildRssXml(items: RssItem[]): string {
  const sorted = [...items].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime()).slice(0, 40);
  const lastBuild = (sorted[0]?.pubDate ?? new Date()).toUTCString();

  const itemXml = sorted
    .map(
      (it) => `    <item>
      <title>${escXml(it.title)}</title>
      <link>${escXml(it.url)}</link>
      <guid isPermaLink="true">${escXml(it.url)}</guid>
      <pubDate>${it.pubDate.toUTCString()}</pubDate>${it.category ? `\n      <category>${escXml(it.category)}</category>` : ""}
      <description>${escXml(it.description)}</description>
    </item>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(`${SITE_NAME} — Turnee Esports & Recap-uri Moldova`)}</title>
    <link>${escXml(SITE_URL)}</link>
    <atom:link href="${escXml(`${SITE_URL}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${escXml(SITE_DESCRIPTION)}</description>
    <language>ro-MD</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
${itemXml}
  </channel>
</rss>
`;
}
