import { describe, expect, it } from "vitest";
import { levelProgress } from "./levels";

describe("levelProgress", () => {
  it("găsește nivelul și ELO-ul lipsă până la următorul", () => {
    expect(levelProgress(1650)).toEqual({ level: 8, toNext: 101, pct: 54 });
    expect(levelProgress(501)).toEqual({ level: 2, toNext: 250, pct: 0 });
  });
  it("nivelul 10 n-are plafon", () => {
    expect(levelProgress(3595)).toEqual({ level: 10, toNext: null, pct: 100 });
  });
  it("sub pragul minim rămâne nivelul 1", () => {
    expect(levelProgress(50).level).toBe(1);
  });
});
