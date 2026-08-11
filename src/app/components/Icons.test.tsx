import { describe, expect, it } from "vitest";
import { MdFlag } from "./Icons";

describe("MdFlag", () => {
  it("keeps a visible Moldovan coat of arms at the compact size", () => {
    type SvgNode = { props?: Record<string, unknown> };
    const element = MdFlag({ size: 9 });
    const children: SvgNode[] = Array.isArray(element.props.children)
      ? element.props.children
      : [element.props.children];
    const coatOfArms = children.find(
      (child) => child?.props?.["data-coat-of-arms"] === "moldova",
    );

    expect(element.props["data-country"]).toBe("MD");
    expect(coatOfArms).toBeDefined();
    expect(coatOfArms?.props?.children).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ props: expect.objectContaining({ fill: "#FFD34E" }) }),
      ]),
    );
  });
});
