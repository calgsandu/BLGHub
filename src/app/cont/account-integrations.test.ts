import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const appDir = join(process.cwd(), "src/app");
const read = (path: string) => readFileSync(join(appDir, path), "utf8");

function actionBlock(source: string, name: string, nextName?: string): string {
  const start = source.indexOf(`export async function ${name}`);
  const end = nextName ? source.indexOf(`export async function ${nextName}`, start) : source.length;
  return source.slice(start, end);
}

describe("account settings integrations", () => {
  it("revalidates the settings route after profile and unlink mutations", () => {
    const actions = read("cont/actions.ts");

    expect(actionBlock(actions, "updateProfile", "refreshFaceit")).toContain('revalidatePath("/cont/setari")');
    expect(actionBlock(actions, "unlinkFaceit", "unlinkDiscord")).toContain('revalidatePath("/cont/setari")');
    expect(actionBlock(actions, "unlinkDiscord", "markNotificationsSeen")).toContain('revalidatePath("/cont/setari")');
  });

  it("returns OAuth flows to the connections section in settings", () => {
    const discordStart = read("api/discord/start/route.ts");
    const discordCallback = read("api/discord/callback/route.ts");
    const faceitStart = read("api/faceit/start/route.ts");
    const faceitCallback = read("api/faceit/callback/route.ts");

    expect(discordStart).toContain("/cont/setari?discord=neconfigurat#conexiuni");
    expect(discordCallback).toContain("/cont/setari?discord=${status}#conexiuni");
    expect(faceitStart).toContain("/cont/setari?faceit=neconfigurat#conexiuni");
    expect(faceitCallback).toContain("/cont/setari?faceit=${status}#conexiuni");
  });

  it("puts FACEIT and Discord first on the account overview, with OAuth when unlinked", () => {
    const overview = read("cont/page.tsx");
    const linked = read("cont/LinkedAccounts.tsx");

    expect(overview).toContain("<LinkedAccounts");
    expect(overview).toContain("<CsStats");
    expect(linked).toContain('href="/api/faceit/start"');
    expect(linked).toContain('href="/api/discord/start"');
    expect(linked).toContain('href="/cont/setari#conexiuni"');
    expect(overview).not.toContain("Jucător înregistrat / Moldova");
  });

  it("sends a player without FACEIT from the enrollment to the connections section", () => {
    for (const page of ["EnrollmentClient.tsx", "join/[token]/page.tsx"]) {
      expect(read(`turnee/[slug]/inscriere/${page}`)).toContain('href="/cont/setari#conexiuni"');
    }
  });
});
