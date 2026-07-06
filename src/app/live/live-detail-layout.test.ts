import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const pageSource = readFileSync(join(root, "src/app/live/[id]/page.tsx"), "utf8");
const liveClientSource = readFileSync(join(root, "src/app/live/LiveClient.tsx"), "utf8");
const liveCss = readFileSync(join(root, "src/app/live/live.css"), "utf8");

describe("live match detail layout", () => {
  it("keeps match navigation actions pinned to opposite edges", () => {
    expect(pageSource).toContain('className="match-detail-actions"');
    expect(liveCss).toMatch(/\.match-detail-actions\s*{[^}]*display:\s*flex;[^}]*justify-content:\s*space-between;/s);
  });

  it("keeps commentary visually separated from the score board", () => {
    expect(pageSource).toContain('className="ls-section match-detail-section"');
    expect(liveCss).toMatch(/\.match-detail-section\s+\.live-cmt\s*{[^}]*margin-top:\s*clamp\(36px,\s*5vw,\s*56px\);/s);
  });

  it("uses the shared ghost button flex layout for match detail links", () => {
    expect(liveClientSource).toContain('className="ls-ghost-btn live-match-link"');
    expect(liveClientSource).not.toContain('display: "inline-block"');
    expect(liveCss).toMatch(/\.live-match-link\s*{[^}]*margin-top:\s*10px;[^}]*}/s);
  });
});
