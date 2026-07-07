import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { discordDisplayName } from "./discordOAuth";

describe("discordDisplayName", () => {
  it("preferă global_name", () => {
    expect(discordDisplayName({ username: "sandu_123", global_name: "Sandu" })).toBe("Sandu");
  });
  it("cade pe username fără global_name", () => {
    expect(discordDisplayName({ username: "sandu_123", global_name: null })).toBe("sandu_123");
    expect(discordDisplayName({ username: "sandu_123" })).toBe("sandu_123");
  });
});
