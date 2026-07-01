export const STEAM_IMG = (id: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`;
export const STEAM_HEADER = (id: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`;

// Real games BLG HUB runs, centered in the hero stage. Ordered so the marquee
// titles (CS2, EA FC) land near the middle of the fan, fillers on the wings.
export const HOME_LINEUP = ["dota2", "ufc", "eafc26", "cs2", "clashroyale", "tekken8", "r6"];

// Card/banner art: prefer a real uploaded image, fall back to Steam art, else none.
type GameArt = { imageUrl?: string | null; steamAppId?: number | null };
export function gameArt(g: GameArt | undefined, kind: "poster" | "banner"): string | undefined {
  const url =
    g?.imageUrl ?? (g?.steamAppId ? (kind === "poster" ? STEAM_IMG : STEAM_HEADER)(g.steamAppId) : null);
  return url ? `url(${url})` : undefined;
}
