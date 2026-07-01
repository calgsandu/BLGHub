import { describe, expect, it } from "vitest";
import GlitchText from "./GlitchText";

describe("GlitchText", () => {
  it("exposes a scalable glitch offset for large display text", () => {
    const element = GlitchText({ children: "React Bits" });

    expect(element).toMatchObject({
      props: {
        style: expect.objectContaining({
          "--glitch-offset": "0.035em",
        }),
      },
    });
  });
});
