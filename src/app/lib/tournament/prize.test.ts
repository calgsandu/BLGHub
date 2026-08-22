import { describe, expect, it } from "vitest";
import { formatPrize } from "./prize";

const NB = " "; // spațiile din sumă sunt insecabile ca să nu rupă „5 000 lei” pe două rânduri

describe("formatPrize", () => {
  it("adaugă unitatea și separatorul la sumele scrise doar cu cifre", () => {
    expect(formatPrize("5000")).toBe(`5${NB}000${NB}lei`);
    expect(formatPrize("3500")).toBe(`3${NB}500${NB}lei`);
    expect(formatPrize("500")).toBe(`500${NB}lei`);
  });
  it("normalizează sumele care au deja spații", () => {
    expect(formatPrize("5 000")).toBe(`5${NB}000${NB}lei`);
    expect(formatPrize(`5${NB}000`)).toBe(`5${NB}000${NB}lei`);
  });
  it("lasă textul liber neatins", () => {
    expect(formatPrize("2 500 lei + trofeu")).toBe("2 500 lei + trofeu");
    expect(formatPrize("5 000 lei")).toBe("5 000 lei");
  });
  it("cade pe fallback când nu există premiu", () => {
    expect(formatPrize(null)).toBe("—");
    expect(formatPrize("   ")).toBe("—");
    expect(formatPrize("", "")).toBe("");
  });
});
