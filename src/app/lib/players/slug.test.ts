import { describe, expect, it } from "vitest";
import { playerSlug } from "./slug";

describe("playerSlug", () => {
  it("kebab-case cu diacritice normalizate", () => {
    expect(playerSlug("Andrei Șerban", new Set())).toBe("andrei-serban");
    expect(playerSlug("Ion_Țărănuș 99", new Set())).toBe("ion-taranus-99");
  });
  it("sufix numeric la coliziune", () => {
    const taken = new Set(["andrei-serban", "andrei-serban-2"]);
    expect(playerSlug("Andrei Șerban", taken)).toBe("andrei-serban-3");
  });
  it("fallback pentru input gol sau doar simboluri", () => {
    expect(playerSlug("", new Set())).toBe("player");
    expect(playerSlug("!!!", new Set())).toBe("player");
    expect(playerSlug("", new Set(["player"]))).toBe("player-2");
  });
});
