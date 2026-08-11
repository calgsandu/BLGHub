import { describe, expect, it, vi } from "vitest";
import { projectResendEvent, type WebhookRepository } from "./webhook";

describe("Resend webhook projection", () => {
  it("deduplicates the same svix id", async () => {
    const seen = new Set<string>();
    const repo: WebhookRepository = {
      insertWebhookEvent: vi.fn(async ({ svixId }) => {
        if (seen.has(svixId)) return false;
        seen.add(svixId);
        return true;
      }),
      updateDelivery: vi.fn(),
      suppressRecipients: vi.fn(),
      updateContactSubscription: vi.fn(),
    };
    const event = {
      type: "email.delivered" as const,
      created_at: "2026-07-20T10:00:00.000Z",
      data: {
        broadcast_id: undefined,
        created_at: "2026-07-20T10:00:00.000Z",
        email_id: "re_1",
        from: "BLG Hub <hello@blghub.md>",
        to: ["player@example.com"],
        subject: "Test",
      },
    };

    await projectResendEvent(event, { svixId: "msg_1" }, { repo });
    await projectResendEvent(event, { svixId: "msg_1" }, { repo });

    expect(repo.insertWebhookEvent).toHaveBeenCalledTimes(2);
    expect(repo.updateDelivery).toHaveBeenCalledTimes(1);
  });
});
