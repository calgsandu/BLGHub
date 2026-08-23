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
  const caption = (() => {
    const from = css.indexOf(".flip-front-caption {");
    return css.slice(from, css.indexOf("}", from));
  })();

  // iOS Safari paints a child that owns a stacking context outside its parent's
  // backface-visibility, which left the nickname legible — mirrored — over the
  // back of a flipped card. The caption must sit above the photo through DOM
  // order alone: absolutely positioned, z-index untouched.
  it("puts the caption over the photo without a stacking context", () => {
    expect(caption).toContain("position: absolute");
    expect(caption).not.toContain("z-index");
    expect(css).not.toContain(".flip-front::after");
  });

  // An earlier fix toggled `visibility` half-way through the turn; it hid the
  // name but stalled the flip for a beat. Nothing may switch mid-animation.
  it("never toggles a face mid-flip", () => {
    const flipRules = css.match(/\.flip-[^{}]*\{[^}]*\}/g) ?? [];
    expect(flipRules.length).toBeGreaterThan(5);
    const toggles = flipRules.filter((rule) =>
      rule.replace(/-?\bbackface-visibility:[^;]*;/g, "").includes("visibility:"),
    );
    expect(toggles).toEqual([]);
  });
});
