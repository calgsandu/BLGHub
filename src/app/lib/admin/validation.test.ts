import { describe, it, expect } from "vitest";
import { isUniqueViolation, slugify } from "./validation";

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

describe("isUniqueViolation", () => {
  it("reads the Postgres code through Drizzle's wrapper", () => {
    const wrapped = new Error("Failed query: insert into …", { cause: Object.assign(new Error("dup"), { code: "23505" }) });
    expect(isUniqueViolation(wrapped)).toBe(true);
    expect(isUniqueViolation(Object.assign(new Error("fk"), { code: "23503" }))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
