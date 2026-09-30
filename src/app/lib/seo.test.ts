import { describe, expect, it } from "vitest";
import { clip, pageMeta } from "./seo";

describe("clip", () => {
  it("leaves short text alone and collapses whitespace", () => {
    expect(clip("Turneu  CS2\n online.")).toBe("Turneu CS2 online.");
  });
  it("cuts on a word boundary under the limit", () => {
    const out = clip("unu doi trei patru cinci", 14);
    expect(out).toBe("unu doi trei…");
    expect(out.length).toBeLessThanOrEqual(14);
  });
});

describe("pageMeta", () => {
  it("gives every page its own canonical and a fallback preview image", () => {
    const m = pageMeta({ title: "Turnee", path: "/turnee", description: "d" });
    expect(m.alternates?.canonical).toBe("/turnee");
    expect(m.openGraph).toMatchObject({ url: "/turnee", title: "Turnee - BLG Hub", images: ["/opengraph-image"] });
  });
});
