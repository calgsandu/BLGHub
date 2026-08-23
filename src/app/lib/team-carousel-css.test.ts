import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");

const mobileBlocks = Array.from(css.matchAll(/@media \(max-width: 760px\) \{([\s\S]*?)\n\}/g)).map(
  (match) => match[1],
);
const teamBlock = mobileBlocks.find((block) => block.includes(".team-grid"));

describe("mobile team carousel CSS", () => {
  it("uses free momentum scrolling instead of scroll snap", () => {
    expect(teamBlock).toBeDefined();
    expect(teamBlock).not.toContain("scroll-snap-type");
    expect(teamBlock).not.toContain("scroll-snap-align");
  });

  // A finger landing on the carousel must still be able to scroll the page:
  // `touch-action: pan-x` and `overscroll-behavior-y: none` both swallow that.
  it("never traps vertical swipes", () => {
    expect(teamBlock).not.toMatch(/touch-action:\s*pan-x/);
    expect(teamBlock).not.toMatch(/overscroll-behavior(-y)?:\s*none/);
    expect(teamBlock).toContain("overscroll-behavior-x: contain");
  });
});

describe("carousels and the pong court", () => {
  it("leave vertical scrolling to the page", () => {
    const stage = css.slice(css.indexOf(".card-stage .stack-mobile {"));
    expect(stage.slice(0, stage.indexOf("}"))).not.toMatch(/touch-action:\s*pan-x/);
    // The court only claims the drag while a game is running.
    expect(css).toMatch(/\.arcade-canvas \{[^}]*touch-action:\s*pan-y/);
    expect(css).toContain('.arcade-screen[data-running="true"] .arcade-canvas { touch-action: none; }');
  });
});

describe("sticky nav", () => {
  // iOS paints the status-bar strip by extending the topmost element's colour, so
  // the CRT overlay must stay under the nav or the page shows through up there.
  it("outranks the CRT overlay", () => {
    const zIndex = (selector: string) => {
      const block = css.slice(css.indexOf(selector + " {"));
      return Number(/z-index:\s*(\d+)/.exec(block.slice(0, block.indexOf("}")))?.[1]);
    };
    expect(zIndex(".site-nav")).toBeGreaterThan(zIndex("body::before"));
    expect(zIndex("body::before")).toBeGreaterThan(zIndex("body::after"));
  });
});

describe("winner badge", () => {
  // The badge grows a line whenever a champion's name wraps; without a floor it
  // ends up shorter on cards whose name fits on one line.
  it("keeps one height whether the name wraps or not", () => {
    expect(css).toMatch(/\.winner-card \.champ \{[^}]*min-height:\s*\d+px/);
    expect(css).toMatch(/\.winner-card \.champ \.medal \{[^}]*flex: 0 0 40px/);
  });
});

describe("team flip card", () => {
  // Safari leaked the front caption through the back of a flipped card, so the
  // hiding cannot rely on backface-visibility alone.
  it("hides the face that is turned away", () => {
    expect(css).toContain('.flip-back { visibility: hidden; }');
    expect(css).toContain('.flip-card[data-flipped="true"] .flip-front { visibility: hidden; }');
    expect(css).toContain('.flip-card[data-flipped="true"] .flip-back { visibility: visible; }');
  });

  it("switches faces half-way through the turn", () => {
    const flip = /transition: transform (\d+)ms/.exec(css.slice(css.indexOf(".flip-inner {")));
    const swap = /transition: visibility 0s (\d+)ms/.exec(css.slice(css.indexOf(".flip-face {")));
    expect(Number(swap?.[1])).toBe(Math.round(Number(flip?.[1]) / 2));
  });
});
