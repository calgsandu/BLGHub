import type { Metadata } from "next";
import { Chakra_Petch, IBM_Plex_Sans, JetBrains_Mono, Silkscreen } from "next/font/google";
import "./globals.css";
import { SiteNav } from "./components/SiteNav";
import { SiteFooter } from "./components/SiteFooter";
import { CardHoverGlow } from "./components/CardHoverGlow";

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

export const metadata: Metadata = {
  title: "BLG Hub - Casa esportului din Moldova",
  description:
    "Platformă de turnee esports din Republica Moldova. Înscrie-te, joacă, urmărește meciuri live și vezi bracket-uri.",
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
        <CardHoverGlow />
        <SiteNav />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
