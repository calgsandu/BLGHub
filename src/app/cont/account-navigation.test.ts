import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getAccountNavKey } from "./account-navigation";

describe("getAccountNavKey", () => {
  it.each([
    ["/cont", "overview"],
    ["/cont/echipe", "teams"],
    ["/cont/echipe/12", "teams"],
    ["/cont/avatar", "avatar"],
    ["/cont/setari", "settings"],
  ])("maps %s to %s", (pathname, expected) => {
    expect(getAccountNavKey(pathname)).toBe(expected);
  });
});

describe("account shell", () => {
  const contDir = join(process.cwd(), "src/app/cont");

  it("renders the persistent route-aware navigation from the account layout", () => {
    const layout = readFileSync(join(contDir, "layout.tsx"), "utf8");
    const nav = readFileSync(join(contDir, "AccountNav.tsx"), "utf8");

    expect(layout).toContain("<AccountNav");
    expect(layout).toContain('className="aw-shell"');
    expect(nav).toContain("usePathname");
    expect(nav).toContain("ACCOUNT_NAV_ITEMS.map");
  });

  it("keeps mutations out of the overview and renders the player command center", () => {
    const source = readFileSync(join(contDir, "page.tsx"), "utf8");

    expect(source).not.toContain('import { ProfileForm }');
    expect(source).not.toContain('import { SecurityForm }');
    expect(source).not.toContain('import { ConnectionsCard }');
    expect(source).toContain('className="aw-player-hero"');
    expect(source).toContain('className="aw-scoreboard"');
  });

  it("centralizes profile, connections, and security in settings", () => {
    const source = readFileSync(join(contDir, "setari/page.tsx"), "utf8");

    expect(source).toContain('import { ProfileForm }');
    expect(source).toContain('import { ConnectionsCard }');
    expect(source).toContain('import { SecurityForm }');
    expect(source).toContain('id="identitate"');
    expect(source).toContain('id="conexiuni"');
    expect(source).toContain('id="securitate"');
  });

  it("keeps the existing create-team action contract in the live-preview form", () => {
    const source = readFileSync(join(contDir, "echipe/new/TeamCreateForm.tsx"), "utf8");

    expect(source).toContain('import { createTeam');
    expect(source).toContain('name="name"');
    expect(source).toContain('name="tag"');
    expect(source).toContain('name="logoUrl"');
    expect(source).toContain("<TeamBadge");
  });

  it("marks the authenticated new-team route as dynamic", () => {
    const source = readFileSync(join(contDir, "echipe/new/page.tsx"), "utf8");

    expect(source).toContain('export const dynamic = "force-dynamic"');
  });

  it("renders team collection and roster management as account workspace views", () => {
    const index = readFileSync(join(contDir, "echipe/page.tsx"), "utf8");
    const detail = readFileSync(join(contDir, "echipe/[id]/page.tsx"), "utf8");

    expect(index).toContain("aw-team-index");
    expect(index).toContain('className="aw-invite-queue"');
    expect(detail).toContain("aw-team-masthead");
    expect(detail).toContain("aw-roster-command");
  });

  it("keeps all avatar controls in the redesigned studio", () => {
    const source = readFileSync(join(contDir, "AvatarEditor.tsx"), "utf8");

    expect(source).toContain("AVATAR_OPTIONS");
    expect(source).toContain("saveAvatarConfig");
    expect(source).toContain('className="aw-avatar-studio"');
    expect(source).toContain('className="aw-avatar-controls"');
  });

  it("supports the 390px mobile dock, safe areas, and reduced motion", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("@media (max-width: 390px)");
    expect(css).toContain(".aw-shell");
    expect(css).toContain(".aw-nav-link[data-active]");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
