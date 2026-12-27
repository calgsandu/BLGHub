import { describe, it, expect } from "vitest";
import {
  computeRandomSlotAssignments,
  computeReseed,
  deriveStandings,
  validateSlotAssignments,
} from "./workspace";
import type { MatchView } from "../db/queries/matches";

describe("computeReseed", () => {
  it("maps order to contiguous seeds starting at 1", () => {
    expect(computeReseed([30, 10, 20])).toEqual([
      { entryId: 30, seed: 1 },
      { entryId: 10, seed: 2 },
      { entryId: 20, seed: 3 },
    ]);
  });
  it("handles a single entry", () => {
    expect(computeReseed([7])).toEqual([{ entryId: 7, seed: 1 }]);
  });
  it("preserves the given order and length", () => {
    const out = computeReseed([5, 4, 3, 2, 1]);
    expect(out.map((o) => o.entryId)).toEqual([5, 4, 3, 2, 1]);
    expect(out).toHaveLength(5);
  });
});

describe("bracket slot assignment helpers", () => {
  it("rejects assigning the same entry to two bracket slots", () => {
    expect(validateSlotAssignments(
      [
        { matchId: 10, slot: 1 },
        { matchId: 10, slot: 2 },
      ],
      [
        { matchId: 10, slot: 1, entryId: 7 },
        { matchId: 10, slot: 2, entryId: 7 },
      ],
      [7, 8],
    )).toEqual({ ok: false, error: "Participantul este deja așezat în bracket." });
  });

  it("rejects assigning an entry that is not registered in the tournament", () => {
    expect(validateSlotAssignments(
      [{ matchId: 10, slot: 1 }],
      [{ matchId: 10, slot: 1, entryId: 99 }],
      [7, 8],
    )).toEqual({ ok: false, error: "Participant invalid pentru acest turneu." });
  });

  it("shuffles entries and fills available slots without duplicating participants", () => {
    const out = computeRandomSlotAssignments(
      [1, 2, 3],
      [
        { matchId: 10, slot: 1 },
        { matchId: 10, slot: 2 },
        { matchId: 11, slot: 1 },
        { matchId: 11, slot: 2 },
      ],
      () => 0.75,
    );

    expect(out).toEqual([
      { matchId: 10, slot: 1, entryId: 1 },
      { matchId: 10, slot: 2, entryId: 3 },
      { matchId: 11, slot: 1, entryId: 2 },
      { matchId: 11, slot: 2, entryId: null },
    ]);
  });

  it("never leaves a match empty while another one is full", () => {
    const slots = [1, 2, 3, 4].flatMap((matchId) => [1, 2].map((slot) => ({ matchId, slot })));
    for (let i = 0; i < 50; i++) {
      const out = computeRandomSlotAssignments([1, 2, 3, 4, 5], slots);
      expect(new Set(out.filter((a) => a.entryId).map((a) => a.matchId)).size).toBe(4);
      expect(new Set(out.flatMap((a) => a.entryId ?? [])).size).toBe(5);
    }
  });
});

function m(p: Partial<MatchView> & Pick<MatchView, "round" | "bracket" | "participants">): MatchView {
  return {
    id: 1, roundLabel: null, position: 0, bestOf: 1, status: "done",
    streamUrl: null, nextMatchId: null, ...p,
  } as MatchView;
}

describe("deriveStandings", () => {
  it("returns no champion for an empty bracket", () => {
    expect(deriveStandings([])).toEqual({ champion: null, rounds: [] });
  });
  it("takes the champion from the done final match winner", () => {
    const matches: MatchView[] = [
      m({ round: 1, roundLabel: "Semifinale", bracket: "winners", participants: [
        { slot: 1, entryId: 1, name: "A", score: 2, placement: null, points: null, isWinner: true },
        { slot: 2, entryId: 2, name: "B", score: 1, placement: null, points: null, isWinner: false },
      ] }),
      m({ round: 2, roundLabel: "Finală", bracket: "final", participants: [
        { slot: 1, entryId: 1, name: "A", score: 3, placement: null, points: null, isWinner: true },
        { slot: 2, entryId: 3, name: "C", score: 0, placement: null, points: null, isWinner: false },
      ] }),
    ];
    const s = deriveStandings(matches);
    expect(s.champion).toBe("A");
    expect(s.rounds.map((r) => r.label)).toEqual(["Semifinale", "Finală"]);
    expect(s.rounds[0].matches[0]).toEqual({ p1: "A", p2: "B", score1: 2, score2: 1, winner: "A" });
  });
  it("yields no champion while the final is not done", () => {
    const matches: MatchView[] = [
      m({ round: 1, roundLabel: "Finală", bracket: "final", status: "pending", participants: [
        { slot: 1, entryId: 1, name: "A", score: null, placement: null, points: null, isWinner: false },
        { slot: 2, entryId: 2, name: "B", score: null, placement: null, points: null, isWinner: false },
      ] }),
    ];
    expect(deriveStandings(matches).champion).toBeNull();
  });
});
