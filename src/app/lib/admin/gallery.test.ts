import { describe, it, expect } from "vitest";
import { parseGallery, galleryToText } from "./gallery";

describe("parseGallery", () => {
  it("returns [] for empty/null", () => {
    expect(parseGallery(null)).toEqual([]);
    expect(parseGallery("")).toEqual([]);
    expect(parseGallery("   \n  \n")).toEqual([]);
  });

  it("parses url-only lines", () => {
    expect(parseGallery("/ig/a.jpg\nhttps://x/b.png")).toEqual([
      { url: "/ig/a.jpg" },
      { url: "https://x/b.png" },
    ]);
  });

  it("parses url + caption split on first pipe", () => {
    expect(parseGallery("/ig/a.jpg | Finala 1v1")).toEqual([
      { url: "/ig/a.jpg", caption: "Finala 1v1" },
    ]);
  });

  it("keeps later pipes inside the caption", () => {
    expect(parseGallery("/ig/a.jpg | A | B")).toEqual([
      { url: "/ig/a.jpg", caption: "A | B" },
    ]);
  });

  it("drops lines without a url and trims whitespace", () => {
    expect(parseGallery("  /ig/a.jpg  |  cap  \n| orphan caption\n   ")).toEqual([
      { url: "/ig/a.jpg", caption: "cap" },
    ]);
  });

  it("round-trips through galleryToText", () => {
    const items = [{ url: "/ig/a.jpg", caption: "cap" }, { url: "/ig/b.jpg" }];
    expect(parseGallery(galleryToText(items))).toEqual(items);
  });
});
