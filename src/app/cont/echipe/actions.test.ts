import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/cont/echipe/actions.ts"), "utf8");

describe("team invitation action", () => {
  it("queues the email only after the invitation is persisted", () => {
    const insert = source.indexOf("await db.insert(teamMembers).values", source.indexOf("export async function inviteMember"));
    const queue = source.indexOf("queueTeamInvitation", insert);

    expect(source).toContain("recipientName");
    expect(source).toContain("recipientPlayerId");
    expect(insert).toBeGreaterThan(-1);
    expect(queue).toBeGreaterThan(insert);
  });
});
