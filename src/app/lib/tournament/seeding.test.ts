import { describe, expect, it } from "vitest";
import { seedByElo } from "./seeding";

describe("seedByElo", () => {
  it("ordonează descrescător după elo mediu, seed 1 = cel mai mare", () => {
    expect(seedByElo([
      { entryId: 10, avgElo: 1400 },
      { entryId: 11, avgElo: 2100 },
      { entryId: 12, avgElo: 1800 },
    ])).toEqual([
      { entryId: 11, seed: 1 },
      { entryId: 12, seed: 2 },
      { entryId: 10, seed: 3 },
    ]);
  });
  it("elo lipsă (0/null) merge la coadă, ordine stabilă", () => {
    expect(seedByElo([
      { entryId: 1, avgElo: null },
      { entryId: 2, avgElo: 1500 },
      { entryId: 3, avgElo: null },
    ])).toEqual([
      { entryId: 2, seed: 1 },
      { entryId: 1, seed: 2 },
      { entryId: 3, seed: 3 },
    ]);
  });
});
