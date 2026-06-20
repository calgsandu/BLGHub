import { describe, it, expect } from "vitest";
import { slugify } from "./validation";

describe("slugify", () => {
  it("lowercases, replaces spaces, strips punctuation", () => {
    expect(slugify("BLG Open Cup #6")).toBe("blg-open-cup-6");
  });
  it("collapses repeats and trims dashes", () => {
    expect(slugify("  Cupa   Codrilor!! ")).toBe("cupa-codrilor");
  });
  it("handles diacritics by stripping to ascii-ish", () => {
    expect(slugify("Chișinău Derby")).toBe("chisinau-derby");
  });
});
