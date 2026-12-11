import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./site";
import { cdn, IMG_W } from "./img";

export const SITE_DESCRIPTION =
  "BLG Hub (blghub.md) organizează turnee esports în Moldova: CS2, EA FC 26, UFC și Clash Royale. Înscrie-te, joacă și urmărește meciurile live.";

const INDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

/**
 * Metadata pentru un URL public: canonical, hreflang ro-MD/ro, descriere și previzualizare proprii.
 * Fără asta, orice pagină fără `openGraph` moștenea og:url-ul, titlul și
 * descrierea homepage-ului, iar Google vedea 20+ pagini cu aceeași descriere.
 */
export function pageMeta({
  title, description, path, image, type = "website", noindex = false,
}: {
  /** Fără „- BLG Hub”: îl adaugă `title.template` din layout. */
  title?: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article" | "profile";
  /** Pagină subțire (fără turnee/conținut): Google o refuză oricum și trage în jos restul site-ului. */
  noindex?: boolean;
}): Metadata {
  const full = title ? `${title} - ${SITE_NAME}` : SITE_NAME;
  // Un `openGraph` definit pe pagină anulează imaginea moștenită din
  // app/opengraph-image.tsx, deci fallback-ul se pune explicit cu dimensiuni.
  const ogImage = image
    ? { url: image, alt: full }
    : { url: "/opengraph-image", width: 1200, height: 630, alt: full };
  const twImage = image ?? "/twitter-image";

  return {
    ...(title ? { title } : {}),
    description,
    // .md e tratat ca gTLD generic: hreflang leagă explicit paginile de Moldova (ro-MD) și română (ro).
    alternates: {
      canonical: path,
      languages: {
        "ro-MD": path,
        ro: path,
        "x-default": path,
      },
    },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: "ro_RO",
      url: path,
      title: full,
      description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: full,
      description,
      images: [twImage],
    },
    robots: noindex ? { index: false, follow: true } : INDEX_ROBOTS,
  };
}

/** Taie la ~155 de caractere pe o limită de cuvânt — cât afișează Google. */
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,.;:–—-]+$/, "")}…`;
}

// Nume + url pe lângă @id: validatorul Google nu leagă mereu @id-ul de graful din
// layout, iar un organizer/author fără nume e raportat ca eroare.
export const ORG_REF = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL };
export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
/** Imagine pentru JSON-LD: fișierul local original pe URL absolut, nu un /_next/image relativ. */
export const ldImage = (url: string) => (url.startsWith("/") ? abs(url) : cdn(url, IMG_W.social));

/** Firimituri pentru Google: Acasă › secțiune › pagină. */
export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Acasă", path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

/** Sinonime reale pe care le caută jucătorii din Moldova (ex. „FIFA” pt. EA FC 26, „CS2” pt. Counter-Strike 2). */
const GAME_SYNONYMS: Record<string, string[]> = {
  cs2: ["Counter-Strike 2", "CS2", "CS 2", "Counter Strike 2"],
  eafc26: ["EA SPORTS FC 26", "EA FC 26", "FC 26", "FIFA 26", "FIFA"],
  ufc: ["EA Sports UFC", "UFC", "UFC 5"],
  clashroyale: ["Clash Royale", "CR"],
  dota2: ["Dota 2", "DOTA 2"],
  tekken8: ["Tekken 8"],
  r6: ["Tom Clancy's Rainbow Six Siege", "Rainbow Six Siege", "R6"],
};

export function gameAliases(slug: string, name: string, short?: string): string[] {
  return [...new Set([name, ...(short ? [short] : []), ...(GAME_SYNONYMS[slug] ?? [])].filter(Boolean))];
}

/**
 * Extrage prețul și moneda reală din textul liber `entryFee` („Gratuit”, „100 MDL / jucător”, „20 EUR”, „250 lei”).
 * Turneele gratuite primesc `price: 0` în loc să fie ignorate din `Offer`.
 */
export function parseOfferFee(entryFee: string | null | undefined): {
  price: number;
  priceCurrency: "MDL" | "EUR" | "USD";
  isFree: boolean;
} | null {
  if (!entryFee) return null;
  const raw = entryFee.trim();
  if (!raw) return null;
  if (/\b(gratuit|gratis|free|fără\s+taxă|fara\s+taxa)\b/i.test(raw)) {
    return { price: 0, priceCurrency: "MDL", isFree: true };
  }
  const match = raw.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  const price = Number(match[1].replace(",", "."));
  if (!Number.isFinite(price)) return null;
  const priceCurrency: "MDL" | "EUR" | "USD" =
    /(?:€|\beur\b|\beuro\b)/i.test(raw)
      ? "EUR"
      : /(?:\$|\busd\b)/i.test(raw)
        ? "USD"
        : "MDL";
  return { price, priceCurrency, isFree: price === 0 };
}

/** Schema.org FAQPage pentru Bing, Perplexity, ChatGPT și grafuri de cunoștințe. */
export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: it.a,
      },
    })),
  };
}

/**
 * Potrivește numele unui jucător sau al unei echipe din podium/campion/roster
 * cu profilul său public indexabil (/jucatori/[slug] sau /echipe/[id]).
 */
export function resolveEntrantHref(
  rawName: string | null | undefined,
  mode: "solo" | "team",
  players: { slug: string; name: string; gamertag: string | null; faceitNickname: string | null }[],
  teams: { id: number; name: string; tag: string | null }[],
): string | undefined {
  if (!rawName) return undefined;
  const clean = rawName.trim();
  if (!clean) return undefined;
  const lower = clean.toLowerCase();
  const paren = /\(([^)]+)\)/.exec(clean)?.[1]?.trim().toLowerCase();
  const base = clean.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g, "").trim().toLowerCase();
  const tokens = new Set([lower, base, ...(paren ? [paren] : [])].filter(Boolean));

  if (mode === "team") {
    const tm = teams.find((t) => {
      const tn = t.name.trim().toLowerCase();
      const tg = t.tag?.trim().toLowerCase();
      return tokens.has(tn) || (tg && tg.length >= 2 && tokens.has(tg));
    });
    if (tm) return `/echipe/${tm.id}`;
  }

  const pl = players.find((p) => {
    const candidates = [p.name, p.gamertag, p.faceitNickname]
      .filter((x): x is string => !!x)
      .map((x) => x.trim().toLowerCase());
    return candidates.some((c) => tokens.has(c));
  });
  if (pl) return `/jucatori/${pl.slug}`;

  if (mode === "solo") {
    const tm = teams.find((t) => tokens.has(t.name.trim().toLowerCase()));
    if (tm) return `/echipe/${tm.id}`;
  }
  return undefined;
}

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const graph = Array.isArray(data) ? { "@context": "https://schema.org", "@graph": data } : { "@context": "https://schema.org", ...data };
  // `<` escapat: un nume de turneu cu „</script>” nu poate închide tag-ul.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}
