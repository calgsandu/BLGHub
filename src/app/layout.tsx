import type { Metadata, Viewport } from "next";
import { Chakra_Petch, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { SiteNav } from "./components/SiteNav";
import { SiteFooter } from "./components/SiteFooter";
import { CardHoverGlow } from "./components/CardHoverGlow";
import { SOCIALS } from "./lib/social";
import { CookieBanner } from "./components/CookieBanner";
import { RouteProgress } from "./components/RouteProgress";
import { BRAND_DISAMBIGUATION, FOUNDER, FOUNDING_DATE, SITE_NAME, SITE_URL } from "./lib/site";
import { SITE_DESCRIPTION } from "./lib/seo";
import { getGames, getGameSlugsWithTournaments } from "./lib/db/queries/games";

// Display: Chakra Petch — squared tech grotesque, the arcade cabinet voice.
const chakra = Chakra_Petch({
  // Every weight is 2 files (latin + latin-ext, both needed for ăâîșț) fetched at
  // High priority, and they were finishing ahead of the LCP backdrop. 500 styled
  // nothing but 10–13px labels, which now use 600.
  weight: ["600", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-display-ui",
  display: "swap",
});
// Body/UI: IBM Plex Sans — terminal-adjacent, high legibility.
const plex = IBM_Plex_Sans({
  weight: ["400", "600", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-body-ui",
  display: "swap",
});
// Two faces, no more. Numbers reuse the display face (see --font-data).

const DESCRIPTION = SITE_DESCRIPTION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  category: "esports",
  title: {
    // Just the brand: link previews already print the tagline as the description,
    // so a strapline in the title only repeated it.
    default: SITE_NAME,
    template: `%s - ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  alternates: {
    types: {
      "application/rss+xml": `${SITE_URL}/feed.xml`,
    },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ro_RO",
    url: SITE_URL,
    title: SITE_NAME,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DESCRIPTION,
  },
};

// Tints the browser chrome around the page to match --blg-black instead of a
// default light strip.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07060C",
};

const ORG_ID = `${SITE_URL}/#organization`;

// Un singur graf, Organization + WebSite legate prin @id. `alternateName` acoperă
// scrierile pe care le tastează lumea în Google și motoarele AI (BLG HUB, BLGHUB, blghub)
// fără să atingă <title>, ca să lege query-ul „blghub” de noi și nu de omonimul de pe .app.
const BRAND_ALIASES = [
  "BLG Hub Moldova",
  "BLG HUB",
  "BLGHUB",
  "BLGHub",
  "blghub",
  "blghub.md",
  "BLG Esports Moldova",
];

const SITE_JSONLD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "SportsOrganization"],
      "@id": ORG_ID,
      name: SITE_NAME,
      alternateName: BRAND_ALIASES,
      description: DESCRIPTION,
      // Ce ne desparte de celelalte „BLG”: Bilibili Gaming și blghub.app.
      disambiguatingDescription: BRAND_DISAMBIGUATION,
      foundingDate: FOUNDING_DATE,
      foundingLocation: {
        "@type": "Place",
        name: "Chișinău, Republica Moldova",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Chișinău",
          addressCountry: "MD",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 47.0105,
          longitude: 28.8638,
        },
      },
      founder: { "@type": "Person", name: FOUNDER },
      sport: "Esports",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-blghub.png`, width: 451, height: 303 },
      // `logo` e doar pentru knowledge panel. `image` e ce citește Google când își
      // alege thumbnail-ul din SERP, și vrea pătrat/mare - de aia icon-512, nu
      // logo-blghub.png (451x303, servit la w=256 în navbar).
      image: `${SITE_URL}/icon-512.png`,
      email: "hello@blghub.md",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "hello@blghub.md",
        url: `${SITE_URL}/contact`,
        areaServed: "MD",
        availableLanguage: ["ro", "ru", "en"],
      },
      // Reciproc: fiecare profil de aici trebuie să aibă blghub.md în bio, altfel
      // Google nu validează legătura și sameAs nu contează.
      sameAs: SOCIALS.map((s) => s.url),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chișinău",
        addressCountry: "MD",
      },
      // .md e tratat de Google ca domeniu generic, nu ca țară: Moldova se spune explicit.
      areaServed: { "@type": "Country", name: "Moldova", identifier: "MD" },
      knowsAbout: [
        "esports",
        "esports Moldova",
        "turnee gaming Chișinău",
        "Counter-Strike 2",
        "FACEIT CS2 Moldova",
        "EA SPORTS FC 26",
        "FIFA Moldova",
        "EA Sports UFC",
        "Clash Royale",
      ],
      subOrganization: {
        "@type": "SportsTeam",
        "@id": `${SITE_URL}/echipa#team`,
        name: "BLG Hub CS2",
        sport: "Counter-Strike 2",
        url: `${SITE_URL}/echipa`,
      },
      subjectOf: { "@id": `${SITE_URL}/despre` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: BRAND_ALIASES,
      url: SITE_URL,
      inLanguage: "ro-MD",
      publisher: { "@id": ORG_ID },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/jucatori?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [allGames, playedSlugs] = await Promise.all([getGames(), getGameSlugsWithTournaments()]);
  const footerGames = allGames
    .filter((g) => playedSlugs.has(g.slug))
    .map((g) => ({ slug: g.slug, short: g.short, name: g.name }));

  return (
    <html
      lang="ro-MD"
      className={`${chakra.variable} ${plex.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSONLD) }}
        />
        <RouteProgress />
        <CardHoverGlow />
        <SiteNav />
        <main>{children}</main>
        <SiteFooter games={footerGames} />
        <CookieBanner />
      </body>
    </html>
  );
}
