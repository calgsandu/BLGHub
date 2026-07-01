import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

describe("mobile team carousel CSS", () => {
  it("uses free momentum scrolling instead of scroll snap", () => {
    const mobileBlocks = Array.from(css.matchAll(/@media \(max-width: 760px\) \{([\s\S]*?)\n\}/g)).map(
      (match) => match[1],
    );
    const teamBlock = mobileBlocks.find((block) => block.includes(".team-grid"));

    expect(teamBlock).toBeDefined();
    expect(teamBlock).not.toContain("scroll-snap-type");
    expect(teamBlock).not.toContain("scroll-snap-align");
    expect(teamBlock).toContain("touch-action: pan-x pinch-zoom");
    expect(teamBlock).toContain("overscroll-behavior-y: none");
  });
});
