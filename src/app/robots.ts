import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";

const PRIVATE_PATHS = [
  "/admin",
  "/api",
  // Nu "/cont": robots.txt potrivește pe prefix, deci bloca și /contact.
  "/cont$",
  "/cont/",
  "/autentificare",
  "/inregistrare",
  "/newsletter",
  "/turnee/*/inscriere",
];

// Roboții motoarelor AI / Answer Engines: acces liber pe tot conținutul public
// (inclusiv /llms.txt, /llms-full.txt, /feed.xml), dar fără rutele cu sesiune/redirect.
const AI_SEARCH_BOTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: AI_SEARCH_BOTS,
        allow: ["/", "/llms.txt", "/llms-full.txt", "/feed.xml"],
        disallow: PRIVATE_PATHS,
      },
      {
        // Google alege thumbnail-ul din SERP dintre imaginile pe care le poate
        // crawla, iar portretele roster (720x960) băteau logo-ul pe homepage. Le scoatem
        // din concurs; restul imaginilor rămân indexabile.
        userAgent: "Googlebot-Image",
        disallow: ["/roster/", "/_next/image?url=%2Froster%2F"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
