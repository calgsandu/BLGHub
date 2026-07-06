import type { Metadata } from "next";
import { Chakra_Petch, IBM_Plex_Sans, JetBrains_Mono, Silkscreen } from "next/font/google";
import "./globals.css";
import { SiteNav } from "./components/SiteNav";
import { SiteFooter } from "./components/SiteFooter";
import { CardHoverGlow } from "./components/CardHoverGlow";
import { CookieBanner } from "./components/CookieBanner";
import { RouteProgress } from "./components/RouteProgress";
import { SITE_NAME, SITE_URL } from "./lib/site";

// Display: Chakra Petch — squared tech grotesque, the arcade cabinet voice.
const chakra = Chakra_Petch({
  weight: ["500", "600", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-display-ui",
  display: "swap",
});
// Body/UI: IBM Plex Sans — terminal-adjacent, high legibility.
const plex = IBM_Plex_Sans({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-body-ui",
  display: "swap",
});
// Numerals: JetBrains Mono — scores, ELO, dates as real cockpit data.
const jbm = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jbm",
  display: "swap",
});
// Pixel: Silkscreen — tiny HUD labels only.
const silk = Silkscreen({
  weight: ["400", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-pixel-ui",
  display: "swap",
});

const DESCRIPTION =
  "Platformă de turnee esports din Republica Moldova. Înscrie-te, joacă, urmărește meciuri live și vezi bracket-uri.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BLG Hub - Casa esportului din Moldova",
    template: `%s - ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  keywords: ["esports", "turnee", "Moldova", "CS2", "EA FC", "gaming", "Chișinău", "bracket", "clasament"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ro_RO",
    url: SITE_URL,
    title: "BLG Hub - Casa esportului din Moldova",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "BLG Hub - Casa esportului din Moldova",
    description: DESCRIPTION,
  },
};

const ORG_JSONLD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/logo-blghub.png`,
  email: "hello@blghub.md",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Chișinău",
    addressCountry: "MD",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ro"
      className={`${chakra.variable} ${plex.variable} ${jbm.variable} ${silk.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSONLD) }}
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
