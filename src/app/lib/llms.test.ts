import { describe, expect, it } from "vitest";
import { buildLlmsFullTxt, buildLlmsTxt, buildRssXml, type LlmsSnapshot } from "./llms";

const SNAP: LlmsSnapshot = {
  games: {
    cs2: {
      id: 1,
      slug: "cs2",
      name: "Counter-Strike 2",
      short: "CS2",
      steamAppId: 730,
      imageUrl: null,
      tint: "#E8A24A",
      tag: "5v5",
      live: true,
      posY: "20%",
    },
  },
  playedSlugs: new Set(["cs2"]),
  activeTournaments: [
    {
      id: 10,
      gameSlug: "cs2",
      name: "BLG CS2 Autumn Cup",
      slug: "blg-cs2-autumn-cup",
      description: "Turneu 5v5 LAN în Chișinău.",
      startsAt: new Date("2026-12-20T10:00:00Z"),
      prize: "10000 MDL",
      maxSlots: 16,
      status: "open",
      mode: "team",
      format: "Single Elimination",
      imageUrl: null,
    },
  ],
  pastTournaments: [
    {
      id: 9,
      gameSlug: "cs2",
      name: "BLG CS2 Cup #1",
      slug: "blg-cs2-cup-1",
      description: null,
      startsAt: new Date("2026-06-15T10:00:00Z"),
      prize: "5000 MDL",
      maxSlots: 16,
      status: "past",
      mode: "team",
      format: "Double Elimination",
      imageUrl: null,
      winner: "Chișinău Five",
    },
  ],
  posts: [
    {
      id: 1,
      slug: "recap-cup-1",
      gameSlug: "cs2",
      tag: "RECAP",
      title: "Chișinău Five câștigă BLG CS2 Cup #1",
      excerpt: "Finală dramatică la iziPlay & premii de 5000 MDL.",
      body: ["Primul paragraf.", "Al doilea paragraf."],
      date: "16 iun. 2026",
      publishedAt: "2026-06-16T12:00:00.000Z",
      read: "3 min",
      imageUrl: null,
    },
  ],
  roster: [
    {
      id: "1",
      handle: "abra",
      name: "Alex",
      role: "IGL",
      game: "CS2",
      initials: "AB",
      accent: "#8B5CF6",
      status: "Roster principal",
      photo: undefined,
      bio: "Căpitanul echipei CS2.",
      stats: [],
    },
  ],
  topPlayers: [
    {
      rank: 1,
      name: "abra",
      metric: "2850 ELO FACEIT (nivel 10)",
      url: "https://blghub.md/jucatori/abra",
    },
  ],
};

describe("llms.txt, llms-full.txt & RSS 2.0 feed builders", () => {
  it("renders spec-compliant llms.txt with disambiguation, hubs, champions, and feeds", () => {
    const txt = buildLlmsTxt(SNAP);
    expect(txt).toContain("# BLG Hub (blghub.md)");
    expect(txt).toContain("Bilibili Gaming");
    expect(txt).toContain("BLG CS2 Autumn Cup");
    expect(txt).toContain("Campion: Chișinău Five");
    expect(txt).toContain("/llms-full.txt");
    expect(txt).toContain("/feed.xml");
  });

  it("renders full RAG context in llms-full.txt including leaderboard, roster, recaps, and FAQ", () => {
    const full = buildLlmsFullTxt(SNAP);
    expect(full).toContain("2850 ELO FACEIT");
    expect(full).toContain("iziPlay Gaming Club");
    expect(full).toContain("Primul paragraf.");
    expect(full).toContain("Frequently Asked Questions");
  });

  it("escapes XML entities cleanly in RSS 2.0 feed", () => {
    const xml = buildRssXml([
      {
        title: "Cup #1 <CS2 & FIFA>",
        url: "https://blghub.md/blog/recap-cup-1",
        description: "Finală la iziPlay & premii \"mari\"",
        pubDate: new Date("2026-06-16T12:00:00Z"),
        category: "RECAP",
      },
    ]);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain("<title>Cup #1 &lt;CS2 &amp; FIFA&gt;</title>");
    expect(xml).toContain("rel=\"self\" type=\"application/rss+xml\"");
  });
});
