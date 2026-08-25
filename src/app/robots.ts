import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/cont", "/autentificare"],
      },
      {
        // Google alege thumbnail-ul din SERP dintre imaginile pe care le poate
        // crawla, iar portretele roster (720x960) bateau logo-ul. Le scoatem
        // din concurs; restul imaginilor raman indexabile.
        userAgent: "Googlebot-Image",
        disallow: ["/roster/", "/_next/image?url=%2Froster%2F"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
