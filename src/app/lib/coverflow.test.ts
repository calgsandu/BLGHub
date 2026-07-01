import { describe, it, expect } from "vitest";
import { coverflowTransform, coverflowZ } from "./coverflow";

describe("coverflowTransform", () => {
  it("centers cleanly at distance 0", () => {
    const t = coverflowTransform(0);
    expect(t.scale).toBeCloseTo(1);
    expect(t.rotate).toBeCloseTo(0);
    expect(t.translateY).toBeCloseTo(0);
    expect(t.translateZ).toBeCloseTo(0);
    expect(t.opacity).toBeCloseTo(1);
  });
  it("tilts in the sign of distance (fan arc, like desktop)", () => {
    expect(coverflowTransform(1).rotate).toBeGreaterThan(0);
    expect(coverflowTransform(-1).rotate).toBeLessThan(0);
  });
  it("shrinks, dims and drops monotonically with |distance|", () => {
    const near = coverflowTransform(0.5);
    const far = coverflowTransform(1.5);
    expect(far.scale).toBeLessThan(near.scale);
    expect(far.opacity).toBeLessThan(near.opacity);
    expect(far.translateY).toBeGreaterThan(near.translateY);
    expect(Math.abs(far.rotate)).toBeGreaterThan(Math.abs(near.rotate));
  });
  it("clamps opacity and scale to sane floors", () => {
    const t = coverflowTransform(5);
    expect(t.opacity).toBeGreaterThanOrEqual(0.36);
    expect(t.scale).toBeGreaterThanOrEqual(0.7);
  });
});

describe("coverflowZ", () => {
  it("stacks the centered card on top", () => {
    expect(coverflowZ(0)).toBe(100);
    expect(coverflowZ(1)).toBeLessThan(coverflowZ(0.3));
    expect(coverflowZ(5)).toBe(0);
  });
});
