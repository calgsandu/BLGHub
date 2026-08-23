import { describe, expect, it } from "vitest";
import { bgImage, cdn } from "./img";

const RAW =
  "https://res.cloudinary.com/xbksdcep/image/upload/v1787233213/blghub/tournaments/ghhymugwa5wecaeukimv.jpg";

describe("cdn", () => {
  it("asks Cloudinary for a resized, auto-format copy", () => {
    expect(cdn(RAW, 340)).toBe(
      "https://res.cloudinary.com/xbksdcep/image/upload/f_auto,q_auto,c_limit,w_680/v1787233213/blghub/tournaments/ghhymugwa5wecaeukimv.jpg",
    );
  });

  it("leaves anything that is not a plain Cloudinary upload alone", () => {
    expect(cdn("/games/cs2.jpg", 340)).toBe("/games/cs2.jpg");
    expect(cdn("https://cdn.cloudflare.steamstatic.com/steam/apps/730/x.jpg", 340)).toBe(
      "https://cdn.cloudflare.steamstatic.com/steam/apps/730/x.jpg",
    );
  });

  it("does not stack a second transform on an already transformed url", () => {
    const once = cdn(RAW, 340);
    expect(cdn(once, 900)).toBe(once);
  });

  it("builds a background-image value, or nothing", () => {
    expect(bgImage(null, 340)).toBeUndefined();
    expect(bgImage("/games/cs2.jpg", 340)).toBe("url(/games/cs2.jpg)");
  });
});
