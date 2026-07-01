import { describe, expect, it } from "vitest";
import { DEFAULT_AVATAR, normalizeAvatarConfig, toClientAvatarConfig } from "./avatar";

describe("normalizeAvatarConfig", () => {
  it("returns the default avatar when config is missing", () => {
    expect(normalizeAvatarConfig(null)).toEqual(DEFAULT_AVATAR);
    expect(normalizeAvatarConfig(undefined)).toEqual(DEFAULT_AVATAR);
  });

  it("keeps valid modular avatar choices", () => {
    expect(normalizeAvatarConfig({
      skin: "warm",
      hair: "fade",
      hairColor: "white",
      eyes: "focus",
      gear: "headset",
      jersey: "cyan",
      background: "ring",
    })).toEqual({
      skin: "warm",
      hair: "fade",
      hairColor: "white",
      eyes: "focus",
      gear: "headset",
      jersey: "cyan",
      background: "ring",
    });
  });

  it("falls back per field for unknown values", () => {
    expect(normalizeAvatarConfig({
      skin: "ghost",
      hair: "fade",
      hairColor: "unknown",
      eyes: "focus",
      gear: "crown",
      jersey: "purple",
      background: "nebula",
    })).toEqual({
      ...DEFAULT_AVATAR,
      hair: "fade",
      eyes: "focus",
      jersey: "purple",
    });
  });

  it("returns a fresh plain object for client component props", () => {
    const raw = Object.assign(Object.create(null), {
      skin: "warm",
      hair: "fade",
      hairColor: "white",
      eyes: "focus",
      gear: "headset",
      jersey: "cyan",
      background: "ring",
    });

    const result = toClientAvatarConfig(raw);

    expect(result).toEqual({
      skin: "warm",
      hair: "fade",
      hairColor: "white",
      eyes: "focus",
      gear: "headset",
      jersey: "cyan",
      background: "ring",
    });
    expect(result).not.toBe(raw);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
  });
});
