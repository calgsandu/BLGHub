// Cloudinary hands back exactly what the admin uploaded, so a 6.9 MB phone photo
// went out untouched behind a 330px tournament card — 93% of the homepage's
// weight sat in one image. Ask for a resized, auto-format copy instead:
// Cloudinary derives it on the first request and serves it from its CDN after.
const UPLOAD = "/image/upload/";

/** Widths are CSS pixels; the transform doubles them so 2x screens stay sharp. */
export function cdn(url: string, width: number): string {
  const at = url.indexOf(UPLOAD);
  if (at === -1 || !url.includes("res.cloudinary.com")) return url;
  const cut = at + UPLOAD.length;
  const rest = url.slice(cut);
  // Already carries a transform (`w_800/`, `f_auto,q_auto/`, …) — leave it alone.
  if (/^[a-z]+_[^/]*\//.test(rest)) return url;
  return `${url.slice(0, cut)}f_auto,q_auto,c_limit,w_${width * 2}/${rest}`;
}

/** `background-image` value for an optional url, resized on the way out. */
export function bgImage(url: string | null | undefined, width: number): string | undefined {
  return url ? `url(${cdn(url, width)})` : undefined;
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
} as const;
