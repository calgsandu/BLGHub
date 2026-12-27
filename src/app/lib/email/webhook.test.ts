import { describe, expect, it, vi } from "vitest";
import { projectResendEvent, type WebhookRepository } from "./webhook";

describe("Resend webhook projection", () => {
  it("retries an event that failed half way, then deduplicates it", async () => {
    const seen = new Set<string>();
    const repo: WebhookRepository = {
      isProcessed: vi.fn(async (svixId) => seen.has(svixId)),
      insertWebhookEvent: vi.fn(async ({ svixId }) => { seen.add(svixId); }),
      updateDelivery: vi.fn().mockRejectedValueOnce(new Error("db down")),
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

    await expect(projectResendEvent(event, { svixId: "msg_1" }, { repo })).rejects.toThrow("db down");
    expect(await projectResendEvent(event, { svixId: "msg_1" }, { repo })).toEqual({ duplicate: false });
    expect(await projectResendEvent(event, { svixId: "msg_1" }, { repo })).toEqual({ duplicate: true });

    expect(repo.updateDelivery).toHaveBeenCalledTimes(2);
  });
});
