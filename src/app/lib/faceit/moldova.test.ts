import { describe, it, expect, vi, beforeEach } from "vitest";
import type { FaceitPlayer } from "./types";
import type { EuRankingItem } from "./client";

const getPlayer = vi.fn<(id: string) => Promise<FaceitPlayer | null>>();
const getEuRankingPage = vi.fn<(offset: number) => Promise<EuRankingItem[] | null>>();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: <T,>(fn: T) => fn }));
vi.mock("./client", () => ({
  faceitConfigured: () => true,
  getPlayer: (id: string) => getPlayer(id),
  getEuRankingPage: (offset: number) => getEuRankingPage(offset),
}));

const { getMoldovaRanking, harvestMdRoster, MD_FACEIT_ROSTER } = await import("./moldova");

/** Clasament EU sintetic: ELO scade cu 1 pe poziție; MD la pozițiile date. */
function fakeEu(mdAt: Set<number>, total = 100_000) {
  return async (offset: number): Promise<EuRankingItem[]> =>
    Array.from({ length: Math.max(0, Math.min(100, total - offset)) }, (_, i) => {
      const pos = offset + i;
      return {
        player_id: `p${pos}`,
        nickname: `n${pos}`,
        country: mdAt.has(pos) ? "md" : "ro",
        faceit_elo: 5000 - pos,
        game_skill_level: 10,
      };
    });
}

const player = (id: string, nick: string, elo: number, country = "md"): FaceitPlayer => ({
  player_id: id,
  nickname: nick,
  country,
  games: { cs2: { faceit_elo: elo, skill_level: 10 } },
});

beforeEach(() => {
  getPlayer.mockReset();
  getEuRankingPage.mockReset();
  getEuRankingPage.mockResolvedValue(null); // implicit: FACEIT picat → lista statică
});

describe("harvestMdRoster", () => {
  it("găsește top MD și se oprește când nimeni mai jos nu-i mai poate depăși", async () => {
    getEuRankingPage.mockImplementation(fakeEu(new Set([3, 250, 1200])));
    const roster = await harvestMdRoster(2);
    expect(roster.map((r) => r.playerId)).toEqual(["p3", "p250"]);
    // Câte 2 pagini pe rând: 0–199 îl găsește pe p3, 200–399 pe p250 și e deja sub el → stop.
    expect(getEuRankingPage).toHaveBeenCalledTimes(4);
  });

  it("aruncă dacă FACEIT nu răspunde deloc, ca eșecul să nu intre în cache", async () => {
    await expect(harvestMdRoster()).rejects.toThrow();
  });

  it("aruncă și la o pagină refuzată la mijloc (429) — o listă pe jumătate ar scoate jucători reali", async () => {
    const eu = fakeEu(new Set([3]));
    getEuRankingPage.mockImplementation(async (offset) => (offset === 400 ? null : eu(offset)));
    await expect(harvestMdRoster()).rejects.toThrow();
  });
});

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

describe("getMoldovaRanking cu lista recalculată", () => {
  it("un avatar care nu vine (429) nu scoate jucătorul din clasament", async () => {
    getEuRankingPage.mockImplementation(fakeEu(new Set([0, 1])));
    getPlayer.mockResolvedValue(null);
    const rows = await getMoldovaRanking(10);
    expect(rows.map((r) => r.playerId)).toEqual(["p0", "p1"]);
    expect(rows[0].elo).toBe(5000);
  });

  it("folosește jucătorii găsiți live și păstrează intrările fixate de mână", async () => {
    getEuRankingPage.mockImplementation(fakeEu(new Set([0, 1])));
    getPlayer.mockImplementation(async (id) => player(id, id, 3000));
    const rows = await getMoldovaRanking(30);
    const ids = rows.map((r) => r.playerId);
    expect(ids).toContain("p0");
    expect(ids).toContain("p1");
    const pinned = MD_FACEIT_ROSTER.find((e) => e.display)!;
    expect(rows.find((r) => r.playerId === pinned.playerId)?.nickname).toBe(pinned.display);
  });
});
