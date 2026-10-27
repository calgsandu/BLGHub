import type { Metadata, Viewport } from "next";
import { Chakra_Petch, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { SiteNav } from "./components/SiteNav";
import { SiteFooter } from "./components/SiteFooter";
import { CardHoverGlow } from "./components/CardHoverGlow";
import { SOCIALS } from "./lib/social";
import { CookieBanner } from "./components/CookieBanner";
import { RouteProgress } from "./components/RouteProgress";
import { BRAND_DISAMBIGUATION, FOUNDER, SITE_NAME, SITE_URL } from "./lib/site";
import { SITE_DESCRIPTION } from "./lib/seo";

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
  title: {
    // Just the brand: link previews already print the tagline as the description,
    // so a strapline in the title only repeated it.
    default: SITE_NAME,
    template: `%s - ${SITE_NAME}`,
  },
  description: DESCRIPTION,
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

// Un singur graf, Organization + WebSite legate prin @id. `alternateName` acopera
// scrierile pe care le tasteaza lumea in Google (BLG HUB, BLGHUB, blghub) fara sa
// atinga <title>, ca sa lege query-ul "blghub" de noi si nu de omonimul de pe .app.
const BRAND_ALIASES = ["BLG Hub Moldova", "BLG HUB", "BLGHUB", "BLGHub", "blghub", "blghub.md"];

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
      // ponytail: foundingDate lipsește intenționat până dă owner-ul data reală.
      foundingLocation: { "@type": "Place", name: "Chișinău, Moldova" },
      founder: { "@type": "Person", name: FOUNDER },
      sport: "Esports",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-blghub.png`, width: 451, height: 303 },
      // `logo` e doar pentru knowledge panel. `image` e ce citeste Google cand isi
      // alege thumbnail-ul din SERP, si vrea patrat/mare - de aia icon-512, nu
      // logo-blghub.png (451x303, servit la w=256 in navbar).
      image: `${SITE_URL}/icon-512.png`,
      email: "hello@blghub.md",
      // Reciproc: fiecare profil de aici trebuie sa aiba blghub.md in bio, altfel
      // Google nu valideaza legatura si sameAs nu conteaza.
      sameAs: SOCIALS.map((s) => s.url),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chișinău",
        addressCountry: "MD",
      },
      // .md e tratat de Google ca domeniu generic, nu ca țară: Moldova se spune explicit.
      areaServed: { "@type": "Country", name: "Moldova", identifier: "MD" },
      knowsAbout: ["esports", "turnee gaming", "Counter-Strike 2", "EA SPORTS FC 26", "EA Sports UFC", "Clash Royale"],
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
      // ponytail: fara SearchAction - nu exista ruta de cautare pe site.
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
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
        <SiteFooter />
        <CookieBanner />
      </body>
    </html>
  );
}
