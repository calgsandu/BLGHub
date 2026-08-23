import { describe, it, expect, vi, beforeEach } from "vitest";
import type { FaceitPlayer } from "./types";

const getPlayer = vi.fn<(id: string) => Promise<FaceitPlayer | null>>();
vi.mock("server-only", () => ({}));
vi.mock("./client", () => ({
  faceitConfigured: () => true,
  getPlayer: (id: string) => getPlayer(id),
}));

const { getMoldovaRanking, MD_FACEIT_ROSTER } = await import("./moldova");

const player = (id: string, nick: string, elo: number, country = "md"): FaceitPlayer => ({
  player_id: id,
  nickname: nick,
  country,
  games: { cs2: { faceit_elo: elo, skill_level: 10 } },
});

beforeEach(() => getPlayer.mockReset());

describe("getMoldovaRanking", () => {
  it("drops profiles that no longer exist or left MD, ranks the rest live", async () => {
    getPlayer.mockImplementation(async (id) => {
      if (id === MD_FACEIT_ROSTER[0].playerId) return null; // deleted account
      if (id === MD_FACEIT_ROSTER[1].playerId) return player(id, "moved", 3500, "de");
      if (id === MD_FACEIT_ROSTER[2].playerId) return player(id, "real", 1000);
      if (id === MD_FACEIT_ROSTER[3].playerId) return player(id, "top", 2000);
      return null;
    });
    const rows = await getMoldovaRanking(10);
    expect(rows.map((r) => r.nickname)).toEqual(["top", "real"]);
    expect(rows.map((r) => r.rank)).toEqual([1, 2]);
  });

  it("falls back to the snapshot only when FACEIT returns nothing at all", async () => {
    getPlayer.mockResolvedValue(null);
    const rows = await getMoldovaRanking(3);
    expect(rows).toHaveLength(3);
    expect(rows[0].nickname).toBe(MD_FACEIT_ROSTER[0].nickname);
  });
});
