import { describe, expect, it } from "vitest";
import { bgImage, cdn } from "./img";

const RAW =
  "https://res.cloudinary.com/xbksdcep/image/upload/v1787233213/blghub/tournaments/ghhymugwa5wecaeukimv.jpg";

describe("cdn", () => {
  it("asks Cloudinary for a resized, auto-format copy", () => {
    expect(cdn(RAW, 340)).toBe(
      "https://res.cloudinary.com/xbksdcep/image/upload/f_auto,q_auto:eco,c_limit,w_680/v1787233213/blghub/tournaments/ghhymugwa5wecaeukimv.jpg",
    );
  });

  it("does not stack a second transform on an already transformed url", () => {
    const once = cdn(RAW, 340);
    expect(cdn(once, 900)).toBe(once);
  });

  it("routes local art through the image optimizer", () => {
    expect(cdn("/games/cs2.jpg", 340)).toBe("/_next/image?url=%2Fgames%2Fcs2.jpg&w=750&q=75");
  });

  // /_next/image 400s on any width outside Next's device/image size lists.
  it("only ever asks for a width the optimizer serves", () => {
    const widths = [16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];
    for (const rendered of [1, 60, 140, 200, 340, 420, 900, 2000]) {
      const asked = Number(/&w=(\d+)&/.exec(cdn("/x.png", rendered))?.[1]);
      expect(widths).toContain(asked);
      expect(asked).toBeGreaterThanOrEqual(Math.min(rendered * 2, 3840));
    }
  });

  it("optimizes Steam art but leaves other remote hosts alone", () => {
    expect(cdn("https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_600x900.jpg", 340)).toContain(
      "/_next/image?url=https%3A%2F%2Fcdn.cloudflare.steamstatic.com",
    );
    const faceit = "https://distribution.faceit-cdn.net/images/abc.jpg";
    expect(cdn(faceit, 70)).toBe(faceit);
  });

  it("leaves svg and data uris untouched", () => {
    expect(cdn("/art/invader.svg", 140)).toBe("/art/invader.svg");
    expect(cdn("data:image/png;base64,AAA", 140)).toBe("data:image/png;base64,AAA");
  });

  it("builds a quoted background-image value, or nothing", () => {
    expect(bgImage(null, 340)).toBeUndefined();
    expect(bgImage("/games/cs2.jpg", 340)).toBe("url('/_next/image?url=%2Fgames%2Fcs2.jpg&w=750&q=75')");
  });

  it("keeps a quote in the url from ending the css string", () => {
    const css = bgImage("https://x.test/a'); color:red; b\\.jpg", 340)!;
    expect(css).toBe("url('https://x.test/a%27); color:red; b%5c.jpg')");
  });
});
