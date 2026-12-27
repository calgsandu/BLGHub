import { describe, it, expect } from "vitest";
import { youtubeIdFromUrl, liveStageLabel, groupPublicBracket, type PublicBracketRow } from "./live";

describe("youtubeIdFromUrl", () => {
  it("parses watch?v=", () => {
    expect(youtubeIdFromUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("parses youtu.be/", () => {
    expect(youtubeIdFromUrl("https://youtu.be/jfKfPfyJRdk")).toBe("jfKfPfyJRdk");
  });
  it("parses /embed/", () => {
    expect(youtubeIdFromUrl("https://www.youtube-nocookie.com/embed/5qap5aO4i9A")).toBe("5qap5aO4i9A");
  });
  it("returns null for non-YouTube or empty", () => {
    expect(youtubeIdFromUrl("https://twitch.tv/foo")).toBeNull();
    expect(youtubeIdFromUrl("")).toBeNull();
    expect(youtubeIdFromUrl(null)).toBeNull();
  });
});

describe("liveStageLabel", () => {
  it("final for final bracket", () => {
    expect(liveStageLabel("Runda 2", "final")).toBe("final");
  });
  it("final when label contains Final", () => {
    expect(liveStageLabel("Finală", "winners")).toBe("final");
  });
  it("semis otherwise", () => {
    expect(liveStageLabel("Semifinale", "winners")).toBe("semis");
    expect(liveStageLabel(null, "winners")).toBe("semis");
  });
});

describe("groupPublicBracket", () => {
  const rows: PublicBracketRow[] = [
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 1, roundLabel: "Semifinale", position: 0, status: "done", slot: 1, name: "A", score: 2 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 1, roundLabel: "Semifinale", position: 0, status: "done", slot: 2, name: "B", score: 1 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 2, roundLabel: "Finală", position: 0, status: "live", slot: 1, name: "A", score: 0 },
    { tournamentId: 5, game: "cs2", title: "Cup", format: "Single elim", round: 2, roundLabel: "Finală", position: 0, status: "live", slot: 2, name: null, score: null },
  ];
  it("groups rows into one bundle with ordered rounds", () => {
    const out = groupPublicBracket(rows);
    expect(out).toHaveLength(1);
    expect(out[0].tournamentId).toBe(5);
    expect(out[0].rounds.map((r) => r.label)).toEqual(["Semifinale", "Finală"]);
  });
  it("builds match a/b/sa/sb and flags", () => {
    const fin = groupPublicBracket(rows)[0].rounds[1].matches[0];
    expect(fin).toEqual({ a: "A", b: "TBD", sa: "—", sb: "—", live: true, done: false });
    const semi = groupPublicBracket(rows)[0].rounds[0].matches[0];
    expect(semi).toEqual({ a: "A", b: "B", sa: 2, sb: 1, live: false, done: true, aWin: false, bWin: false });
  });
  it("names the empty side of a closed match and drops matches nobody can reach", () => {
    const row = (position: number, slot: number, name: string | null): PublicBracketRow => ({
      tournamentId: 5, game: "cs2", title: "Cup", format: "Double elim", round: 1, roundLabel: "LB Runda 1",
      position, status: "done", slot, name, score: null, isWinner: name !== null,
    });
    const [bundle] = groupPublicBracket([row(0, 1, null), row(0, 2, "A"), row(1, 1, null), row(1, 2, null)]);
    expect(bundle.rounds[0].matches.map((x) => [x.a, x.b])).toEqual([["BYE", "A"]]);
  });
  it("hides scores and keeps the winner for winner_only tournaments", () => {
    const woRows: PublicBracketRow[] = [
      { tournamentId: 7, game: "ufc", title: "Fight Night", format: "Single elim", round: 1, roundLabel: "Finală", position: 0, status: "done", slot: 1, name: "A", score: 1, isWinner: true, scoreMode: "winner_only" },
      { tournamentId: 7, game: "ufc", title: "Fight Night", format: "Single elim", round: 1, roundLabel: "Finală", position: 0, status: "done", slot: 2, name: "B", score: 0, isWinner: false, scoreMode: "winner_only" },
    ];
    const m = groupPublicBracket(woRows)[0].rounds[0].matches[0];
    expect(m).toEqual({ a: "A", b: "B", sa: "", sb: "", live: false, done: true, aWin: true, bWin: false });
  });
});
