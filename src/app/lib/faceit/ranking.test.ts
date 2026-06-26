import { describe, it, expect } from "vitest";
import { buildRanking } from "./ranking";
import type { FaceitPlayer } from "./types";

const p = (id: string, nick: string, elo?: number, lvl = 5): FaceitPlayer => ({
  player_id: id,
  nickname: nick,
  games: elo == null ? {} : { cs2: { faceit_elo: elo, skill_level: lvl } },
});

describe("buildRanking", () => {
  it("sorts by elo desc and assigns 1-based ranks", () => {
    const r = buildRanking([p("1", "a", 1200), p("2", "b", 2500), p("3", "c", 1800)], "cs2");
    expect(r.map((x) => x.nickname)).toEqual(["b", "c", "a"]);
    expect(r.map((x) => x.rank)).toEqual([1, 2, 3]);
    expect(r[0].elo).toBe(2500);
  });
  it("drops players without the game key", () => {
    const r = buildRanking([p("1", "a", 1200), p("2", "nogame")], "cs2");
    expect(r).toHaveLength(1);
    expect(r[0].nickname).toBe("a");
  });
  it("returns [] for empty input", () => {
    expect(buildRanking([], "cs2")).toEqual([]);
  });
});
