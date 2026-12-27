import { describe, expect, it } from "vitest";
import { safeNext } from "./next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/turnee/blg-cs2-cup-2/inscriere")).toBe("/turnee/blg-cs2-cup-2/inscriere");
    expect(safeNext("/cont/setari?tab=email#top")).toBe("/cont/setari?tab=email#top");
  });
  it("rejects anything that could leave the site", () => {
    for (const v of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/.//evil.com", "/..//evil.com", "https://evil.com", "evil.com", "", null, undefined, 42]) {
      expect(safeNext(v)).toBe("/cont");
    }
  });
});
