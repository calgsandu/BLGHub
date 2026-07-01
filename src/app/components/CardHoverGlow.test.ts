import { describe, expect, it } from "vitest";
import { CARD_GLOW_SELECTOR } from "./CardHoverGlow";

describe("CardHoverGlow", () => {
  it("only targets explicitly opted-in cards", () => {
    expect(CARD_GLOW_SELECTOR).toBe("[data-card-glow]");
  });
});
