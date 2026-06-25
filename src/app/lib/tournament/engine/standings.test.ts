import { describe, it, expect } from "vitest";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "./standings";

describe("roundRobinStandings", () => {
  it("ranks by points (3/1/0) then wins", () => {
    const ms: StandingsMatch[] = [
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: 3, placement: null, points: null, isWinner: true },
        { entryId: 2, name: "B", score: 1, placement: null, points: null, isWinner: false }] },
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: 2, placement: null, points: null, isWinner: false },
        { entryId: 3, name: "C", score: 2, placement: null, points: null, isWinner: false }] },
    ];
    const s = roundRobinStandings(ms);
    expect(s[0].name).toBe("A");
    expect(s[0].points).toBe(4);
    expect(s[0].wins).toBe(1);
    expect(s[0].draws).toBe(1);
    expect(s.find((r) => r.name === "B")!.points).toBe(0);
    expect(s.map((r) => r.rank)).toEqual([1, 2, 3]);
  });
  it("ignores non-done matches", () => {
    const ms: StandingsMatch[] = [{ status: "pending", bracket: "group", participants: [
      { entryId: 1, name: "A", score: null, placement: null, points: null, isWinner: false },
      { entryId: 2, name: "B", score: null, placement: null, points: null, isWinner: false }] }];
    expect(roundRobinStandings(ms).every((r) => r.played === 0)).toBe(true);
  });
});

describe("brPointsStandings", () => {
  it("sums points across lobbies and ranks", () => {
    const ms: StandingsMatch[] = [
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: null, placement: 1, points: 10, isWinner: true },
        { entryId: 2, name: "B", score: null, placement: 2, points: 8, isWinner: false }] },
      { status: "done", bracket: "group", participants: [
        { entryId: 1, name: "A", score: null, placement: 2, points: 8, isWinner: false },
        { entryId: 2, name: "B", score: null, placement: 1, points: 10, isWinner: true }] },
    ];
    const s = brPointsStandings(ms);
    expect(s[0].points).toBe(18);
    expect(s[0].played).toBe(2);
    expect(s.map((r) => r.rank)).toEqual([1, 2]);
  });
});
