import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { clip, faqJsonLd, gameAliases, pageMeta, parseOfferFee, resolveEntrantHref } from "./seo";
import { bgUrl } from "./img";
import robots from "../robots";

describe("clip", () => {
  it("leaves short text alone and collapses whitespace", () => {
    expect(clip("Turneu  CS2\n online.")).toBe("Turneu CS2 online.");
  });
  it("cuts on a word boundary under the limit", () => {
    const out = clip("unu doi trei patru cinci", 14);
    expect(out).toBe("unu doi trei…");
    expect(out.length).toBeLessThanOrEqual(14);
  });
});

describe("pageMeta", () => {
  it("gives every indexable page canonical, ro-MD/ro hreflang, max-image-preview:large, and fallback OG image", () => {
    const m = pageMeta({ title: "Turnee", path: "/turnee", description: "d" });
    expect(m.alternates?.canonical).toBe("/turnee");
    expect(m.alternates?.languages).toEqual({
      "ro-MD": "/turnee",
      ro: "/turnee",
      "x-default": "/turnee",
    });
    expect(m.openGraph).toMatchObject({
      url: "/turnee",
      title: "Turnee - BLG Hub",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Turnee - BLG Hub" }],
    });
    expect(m.robots).toMatchObject({
      index: true,
      follow: true,
      googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    });
  });

  it("marks thin pages noindex,follow without googleBot index override", () => {
    const m = pageMeta({ title: "Gol", path: "/jocuri/dota2", description: "d", noindex: true });
    expect(m.robots).toEqual({ index: false, follow: true });
  });
});

describe("parseOfferFee", () => {
  it("parses free entry strings into price 0 so free tournaments get Schema.org Offer", () => {
    expect(parseOfferFee("Gratuit")).toEqual({ price: 0, priceCurrency: "MDL", isFree: true });
    expect(parseOfferFee("Free entry")).toEqual({ price: 0, priceCurrency: "MDL", isFree: true });
  });

  it("detects MDL, EUR, and USD accurately", () => {
    expect(parseOfferFee("150 MDL / jucător")).toEqual({ price: 150, priceCurrency: "MDL", isFree: false });
    expect(parseOfferFee("500 lei / echipă")).toEqual({ price: 500, priceCurrency: "MDL", isFree: false });
    expect(parseOfferFee("20 EUR")).toEqual({ price: 20, priceCurrency: "EUR", isFree: false });
    expect(parseOfferFee("15$")).toEqual({ price: 15, priceCurrency: "USD", isFree: false });
    expect(parseOfferFee(null)).toBeNull();
  });
});

describe("gameAliases & faqJsonLd", () => {
  it("includes FIFA synonym for EA FC 26 and CS2 for Counter-Strike 2", () => {
    expect(gameAliases("eafc26", "EA SPORTS FC 26", "EA FC 26")).toContain("FIFA");
    expect(gameAliases("cs2", "Counter-Strike 2", "CS2")).toContain("CS2");
  });

  it("builds valid FAQPage structured data", () => {
    const ld = faqJsonLd([{ q: "Ce este BLG Hub?", a: "Comunitate esports Moldova." }]);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity[0]).toEqual({
      "@type": "Question",
      name: "Ce este BLG Hub?",
      acceptedAnswer: { "@type": "Answer", text: "Comunitate esports Moldova." },
    });
  });
});

describe("resolveEntrantHref & bgUrl", () => {
  const players = [
    { slug: "irares", name: "Blanaru Rareș", gamertag: "iRares", faceitNickname: "iRaresMD" },
    { slug: "abra", name: "Alex", gamertag: "abra", faceitNickname: "abra" },
  ];
  const teams = [{ id: 7, name: "Chișinău Five", tag: "CH5" }];

  it("matches parenthesized gamertags and team names to indexable URLs", () => {
    expect(resolveEntrantHref("Blanaru Rareș (iRares)", "solo", players, teams)).toBe("/jucatori/irares");
    expect(resolveEntrantHref("Chișinău Five", "team", players, teams)).toBe("/echipe/7");
    expect(resolveEntrantHref("Necunoscut", "solo", players, teams)).toBeUndefined();
  });

  it("extracts raw image URLs from CSS url() wrappers", () => {
    expect(bgUrl("url('/_next/image?url=%2Fig%2Fa.webp&w=640&q=75')")).toBe(
      "/_next/image?url=%2Fig%2Fa.webp&w=640&q=75",
    );
    expect(bgUrl(undefined)).toBeUndefined();
  });
});

describe("SEO & crawl architecture regressions", () => {
  const root = process.cwd();
  const read = (p: string) => readFileSync(join(root, p), "utf8");

  it("never links live CTAs to /live/<tournamentId> instead of matchId or /live", () => {
    expect(read("src/app/components/TournamentPoster.tsx")).not.toContain("/live/${tn.id}");
    expect(read("src/app/components/TournamentCard.tsx")).not.toContain("/live/${tn.id}");
  });

  it("keeps /clasament and /jucatori free of server searchParams so Next 16 ISR works", () => {
    expect(read("src/app/clasament/page.tsx")).not.toMatch(/await\s+searchParams/);
    expect(read("src/app/jucatori/page.tsx")).not.toMatch(/await\s+searchParams/);
  });

  it("equips /live/[id] with generateMetadata and generateStaticParams", () => {
    const liveMatchPage = read("src/app/live/[id]/page.tsx");
    expect(liveMatchPage).toContain("export async function generateMetadata");
    expect(liveMatchPage).toContain("export async function generateStaticParams");
  });

  it("disallows auth-redirect traps in robots.txt and welcomes AI search crawlers", () => {
    const r = robots();
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
    const wildcard = rules.find((x) => x.userAgent === "*");
    expect(wildcard?.disallow).toContain("/turnee/*/inscriere");
    expect(wildcard?.disallow).toContain("/newsletter");
    const aiRule = rules.find((x) => Array.isArray(x.userAgent) && x.userAgent.includes("OAI-SearchBot"));
    expect(aiRule).toBeDefined();
  });

  it("does not block /contact with the /cont rule (robots.txt matches by prefix)", () => {
    const rules = [robots().rules].flat();
    for (const rule of rules) {
      const blocked = [rule.disallow ?? []].flat().some((d) =>
        d.endsWith("$") ? "/contact" === d.slice(0, -1) : "/contact".startsWith(d),
      );
      expect(blocked).toBe(false);
    }
  });

  it("server-renders indexable lists instead of a loading skeleton", () => {
    for (const p of ["turnee/(lista)", "clasament", "blog/(lista)", "jucatori"]) {
      expect(existsSync(join(root, "src/app", p, "loading.tsx"))).toBe(false);
    }
  });

  it("keeps partial SportsEvent items out of list pages (Search Console: missing location)", () => {
    expect(read("src/app/turnee/(lista)/page.tsx")).not.toContain('"SportsEvent"');
    expect(read("src/app/jocuri/[slug]/page.tsx")).not.toContain('"SportsEvent"');
  });
});
