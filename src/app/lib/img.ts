// Nothing on this site reaches an optimizer on its own: the art is CSS
// `background-image`, which `next/image` never sees, and Cloudinary hands back
// exactly what the admin uploaded — one tournament cover went out as 6.9 MB of
// JPEG behind a 330px card. Every image URL is rewritten on the way out instead.
const UPLOAD = "/image/upload/";
// Widths /_next/image will serve — Next's default deviceSizes + imageSizes. Any
// other `w` is rejected with a 400, so a request has to snap to this list.
const NEXT_WIDTHS = [
  16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840,
];
// Steam library art is 600x900 whatever we ask for; it is in `remotePatterns`
// so the optimizer may fetch it. Other remote hosts are not, and a request for
// one would 400 — they pass through untouched.
const OPTIMIZED_HOSTS = ["cdn.cloudflare.steamstatic.com"];

function snap(width: number): number {
  return NEXT_WIDTHS.find((w) => w >= width) ?? 3840;
}

/**
 * Widths are CSS pixels; the request doubles them so 2x screens stay sharp.
 * `q_auto:eco` rather than plain `q_auto`: 14% smaller on the photos admins
 * upload, and the difference is invisible behind card-sized art.
 * Cloudinary resizes in the URL, everything else goes through /_next/image
 * (which also converts to WebP/AVIF). Anything we cannot optimize is returned
 * as-is: SVGs, data URIs, and remote hosts the optimizer is not allowed to fetch.
 */
export function cdn(url: string, width: number): string {
  const at = url.indexOf(UPLOAD);
  if (at !== -1 && url.includes("res.cloudinary.com")) {
    const cut = at + UPLOAD.length;
    const rest = url.slice(cut);
    // Already carries a transform (`w_800/`, `f_auto,q_auto/`, …) — leave it alone.
    if (/^[a-z]+_[^/]*\//.test(rest)) return url;
    return `${url.slice(0, cut)}f_auto,q_auto:eco,c_limit,w_${width * 2}/${rest}`;
  }
  if (url.endsWith(".svg") || url.startsWith("data:")) return url;
  const local = url.startsWith("/");
  if (!local && !OPTIMIZED_HOSTS.some((host) => url.startsWith(`https://${host}/`))) return url;
  if (url.startsWith("/_next/image")) return url;
  return `/_next/image?url=${encodeURIComponent(url)}&w=${snap(width * 2)}&q=75`;
}

/** `background-image` value for an optional url, resized on the way out. */
export function bgImage(url: string | null | undefined, width: number): string | undefined {
  // Quoted: an optimizer URL carries `?`, `&` and `=`, and bare url() is picky.
  // A quote or backslash in the URL would end the string and leak into the style.
  return url ? `url('${cdn(url, width).replace(/['\\\n]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)}')` : undefined;
}

/** Extracts the plain URL back out of a `url('...')` CSS string so cards can render real `<img>` tags with `alt`. */
export function bgUrl(bg: string | undefined): string | undefined {
  return bg?.match(/^url\(['"]?([^'"]+)['"]?\)$/)?.[1];
}

/** Rendered widths of the places these images land in, in CSS pixels. */
export const IMG_W = {
  /** 3:4 card art — tournament cards, game posters. */
  poster: 340,
  /** 16:9 strip on top of a blog card. */
  banner: 420,
  /** Full-bleed hero behind a tournament or article. */
  hero: 900,
  /** Open Graph preview. */
  social: 600,
  /** The wordmark: 68px in the navbar, 140px in the footer. */
  logo: 128,
  /** A player's uploaded photo, in the largest tile that shows it. */
  face: 160,
} as const;
