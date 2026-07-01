import type { Game } from "./schema";

export type GameView = {
  id: number;
  slug: string;
  name: string;
  short: string;
  tint: string;
  tag: string;
  live: boolean;
  posY: string;
  steamAppId: number | null;
  imageUrl: string | null;
};

export function gamesBySlug(rows: Game[]): Record<string, GameView> {
  const out: Record<string, GameView> = {};
  for (const g of rows) {
    out[g.slug] = {
      id: g.id, slug: g.slug, name: g.name, short: g.short, tint: g.tint,
      tag: g.tag, live: g.live, posY: g.posY, steamAppId: g.steamAppId, imageUrl: g.imageUrl,
    };
  }
  return out;
}
