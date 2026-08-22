import { describe, expect, it } from "vitest";
import { gameArt, tournamentArt } from "./steam";

const game = { imageUrl: "/games/cs2.jpg", steamAppId: 730 };

describe("tournamentArt", () => {
  it("prefers the tournament's own uploaded image", () => {
    expect(tournamentArt({ imageUrl: "https://cdn/tn.jpg" }, game, "poster")).toBe("url(https://cdn/tn.jpg)");
  });

  it("falls back to the game art when the tournament has none", () => {
    expect(tournamentArt({ imageUrl: null }, game, "poster")).toBe(gameArt(game, "poster"));
  });

  it("returns undefined when neither has art", () => {
    expect(tournamentArt({ imageUrl: null }, { imageUrl: null, steamAppId: null }, "poster")).toBeUndefined();
  });
});
