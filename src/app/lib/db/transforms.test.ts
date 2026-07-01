import { describe, it, expect } from "vitest";
import { gamesBySlug, type GameView } from "./transforms";
import type { Game } from "./schema";

const row = (over: Partial<Game> = {}): Game => ({
  id: 1, slug: "cs2", name: "Counter-Strike 2", short: "CS2",
  steamAppId: 730, imageUrl: null, tint: "#F8C9D4", tag: "FPS", live: true, posY: "20%",
  createdAt: new Date(), ...over,
});

describe("gamesBySlug", () => {
  it("keys games by their slug", () => {
    const map = gamesBySlug([row(), row({ id: 2, slug: "dota", short: "DOTA 2" })]);
    expect(Object.keys(map)).toEqual(["cs2", "dota"]);
    expect(map.cs2.short).toBe("CS2");
  });

  it("maps steamAppId and live through", () => {
    const map = gamesBySlug([row({ steamAppId: 570, live: false })]);
    const g: GameView = map.cs2;
    expect(g.steamAppId).toBe(570);
    expect(g.live).toBe(false);
  });
});
