import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");

describe("site navigation", () => {
  it("uses an opaque surface so scrolling content cannot show through it", () => {
    const navRule = styles.match(/\.site-nav\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    expect(navRule).toContain("background: var(--bg-1)");
  });
});
