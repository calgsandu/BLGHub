import { describe, expect, it } from "vitest";
import { TEAM } from "./team";

describe("TEAM", () => {
  it("each card has concrete stats OR a status line (no empty reveal)", () => {
    for (const player of TEAM) {
      // Real-player cards carry no fabricated stats; they must show a status instead.
      expect(player.stats.length > 0 || !!player.status).toBe(true);
      for (const stat of player.stats) {
        expect(stat.label).toMatch(/\S/);
        expect(stat.value).toMatch(/\S/);
      }
    }
  });

  it("identifies handle, role and game for every player", () => {
    for (const player of TEAM) {
      expect(player.handle).toMatch(/\S/);
      expect(player.role).toMatch(/\S/);
      expect(player.game).toMatch(/\S/);
    }
  });
});
