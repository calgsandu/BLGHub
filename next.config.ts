import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Header-based CSP rather than the nonce variant from the Next docs: nonces force
 * every page into dynamic rendering, and this site prerenders its static pages on
 * purpose. `'unsafe-inline'` on script-src is the cost — Next emits inline
 * bootstrap scripts and we have no nonce to tag them with.
 *
 * ponytail: what still holds without nonces is worth the two lines — no script may
 * load from a foreign origin, `base-uri`/`form-action` block base-tag and form
 * hijacking, `frame-ancestors` backs up X-Frame-Options, `object-src 'none'` kills
 * plugin embeds. Move to nonces (or experimental SRI) if inline scripts ever
 * matter more than static rendering.
 *
 * img-src stays wide: logos and avatars are operator-entered URLs (Cloudinary,
 * Steam CDN, FACEIT CDN, plus manual entries in the admin ImageUpload field).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https:",
  "font-src 'self' data:",
  // ImageUpload posts the file straight to Cloudinary from the browser.
  "connect-src 'self' https://api.cloudinary.com",
  // Match streams embed as youtube-nocookie players.
  "frame-src https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Safari (unlike Chrome) applies this to http://localhost too, so every dev
  // subresource 404s over https and the page renders unstyled on an iPhone.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Skipped in dev: `next dev --experimental-https` would otherwise pin
  // localhost to HTTPS in the browser for two years.
  ...(isDev
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  // Metadata blocantă pentru toți: altfel generateMetadata e trimis prin streaming
  // în <body> (și în HTML-ul ISR din cache), iar Google ignoră canonical-ul din body.
  htmlLimitedBots: /.*/,
  reactCompiler: true,
  experimental: {
    // Prefetch-ul din 16.2. Cele noi (implicite din 16.3) au dus alte site-uri de pe
    // Netlify în buclă: milioane de cereri pe zi, din browserele vizitatorilor.
    // https://github.com/opennextjs/opennextjs-netlify/issues/3573
    // ponytail: de șters când issue-ul se închide.
    prefetchInlining: false,
    optimisticRouting: false,
  },
  images: {
    // WebP only, deliberately. AVIF is ~30% fewer bytes, but decoding it is far
    // more expensive: on a throttled phone it moved LCP's render delay from
    // 862ms to 4345ms and cost 13 points, even though the image arrived sooner
    // and smaller. Bytes are not the bottleneck here, CPU is.
    // Game art we fall back to when a game has no uploaded image. Cloudinary is
    // absent on purpose: it resizes in its own URL (see src/app/lib/img.ts).
    remotePatterns: [{ protocol: "https", hostname: "cdn.cloudflare.steamstatic.com" }],
  },
  async redirects() {
    return [
      { source: "/inregistrare", destination: "/turnee", permanent: true },
      // Vechile tab-uri /clasament?joc=<slug> devin rute statice indexabile /clasament/<slug>.
      {
        source: "/clasament",
        has: [{ type: "query", key: "joc", value: "(?<joc>(?!cs2$)[a-z0-9-]+)" }],
        destination: "/clasament/:joc",
        permanent: true,
      },
      // Domeniul Vercel implicit servea o copie 200 a site-ului (vechiul URL de prod din august).
      // Doar acest host fix: preview-urile au alte hosturi și trebuie să rămână accesibile.
      {
        source: "/:path*",
        has: [{ type: "host", value: "blghub-nine.vercel.app" }],
        destination: "https://blghub.md/:path*",
        permanent: true,
      },
      // Idem pentru subdomeniul Netlify (din 2026-12-08 site-ul e pe Netlify).
      {
        source: "/:path*",
        has: [{ type: "host", value: "blghub.netlify.app" }],
        destination: "https://blghub.md/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
