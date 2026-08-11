import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/admin/registrations/actions.ts"), "utf8");

describe("admin registration email events", () => {
  it("queues approval, waitlist, rejection, and promotion after mutations", () => {
    expect(source).toContain('queueRegistrationEvent("registration-approved", id)');
    expect(source).toContain('queueRegistrationEvent("registration-waitlisted", id)');
    expect(source).toContain('queueRegistrationEvent("registration-rejected", id)');
    expect(source).toContain('queueRegistrationEvent("registration-promoted", promotedId)');
  });
});
