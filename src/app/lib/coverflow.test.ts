import { describe, it, expect } from "vitest";
import { coverflowTransform } from "./coverflow";

describe("coverflowTransform", () => {
  it("centers cleanly at distance 0", () => {
    const t = coverflowTransform(0);
    expect(t.scale).toBeCloseTo(1);
    expect(t.rotateY).toBeCloseTo(0);
    expect(t.translateZ).toBeCloseTo(0);
    expect(t.opacity).toBeCloseTo(1);
  });
  it("rotates inward with sign of distance", () => {
    expect(coverflowTransform(1).rotateY).toBeLessThan(0);
    expect(coverflowTransform(-1).rotateY).toBeGreaterThan(0);
  });
  it("shrinks and dims monotonically with |distance|", () => {
    const near = coverflowTransform(0.5);
    const far = coverflowTransform(1.5);
    expect(far.scale).toBeLessThan(near.scale);
    expect(far.opacity).toBeLessThan(near.opacity);
    expect(Math.abs(far.rotateY)).toBeGreaterThan(Math.abs(near.rotateY));
  });
  it("clamps opacity and scale to sane floors", () => {
    const t = coverflowTransform(5);
    expect(t.opacity).toBeGreaterThanOrEqual(0.25);
    expect(t.scale).toBeGreaterThanOrEqual(0.6);
  });
});
