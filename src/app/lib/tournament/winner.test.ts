import { describe, expect, it } from "vitest";
import { tournamentWinner } from "./winner";

const podium = [{ place: 2, name: "Locul doi" }, { place: 1, name: "Blanaru Rareș" }];

describe("tournamentWinner", () => {
  it("ia numele de pe locul 1 din podium când nu există jucător sau echipă", () => {
    expect(tournamentWinner(null, null, podium)).toBe("Blanaru Rareș");
  });
  it("preferă jucătorul înregistrat", () => {
    expect(tournamentWinner("Sandu", null, podium)).toBe("Sandu");
  });
  it("preferă echipa când nu e jucător", () => {
    expect(tournamentWinner(null, "OBLIVION", podium)).toBe("OBLIVION");
  });
  it("dă null când nu există nici podium", () => {
    expect(tournamentWinner(null, null, [])).toBeNull();
    expect(tournamentWinner(null, null, null)).toBeNull();
  });
  it("nu confundă locul 2 cu câștigătorul", () => {
    expect(tournamentWinner(null, null, [{ place: 2, name: "Locul doi" }])).toBeNull();
  });
});
