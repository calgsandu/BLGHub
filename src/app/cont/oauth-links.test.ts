import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const contDir = join(process.cwd(), "src/app/cont");

describe("OAuth start links", () => {
  it("uses a native anchor for FACEIT so Next does not fetch the external OAuth redirect as RSC", () => {
    const source = readFileSync(join(contDir, "FaceitCard.tsx"), "utf8");

    expect(source).not.toContain('import Link from "next/link"');
    expect(source).toContain('<a href="/api/faceit/start"');
  });

  it("uses a native anchor for Discord so OAuth starts as a browser navigation", () => {
    const source = readFileSync(join(contDir, "ConnectionsCard.tsx"), "utf8");

    expect(source).not.toContain('import Link from "next/link"');
    expect(source).toContain('<a href="/api/discord/start"');
  });
});
