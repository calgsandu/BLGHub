import { describe, expect, it, vi } from "vitest";
import { queueTeamInvitation, queueWelcomeEmail } from "./events";

describe("account email events", () => {
  it("queues welcome once with a stable user id key", async () => {
    const queue = vi.fn().mockResolvedValue({ id: 1, inserted: true });

    await queueWelcomeEmail({ id: "u1", email: "ana@example.com", name: "Ana" }, { queue });

    expect(queue).toHaveBeenCalledWith(expect.objectContaining({
      kind: "welcome",
      idempotencyKey: "welcome:u1",
    }));
  });

  it("does not send a team email when the player disabled team invitations", async () => {
    const queue = vi.fn();

    await queueTeamInvitation({
      teamId: 3,
      teamName: "CRT",
      recipientPlayerId: 9,
      recipient: "ana@example.com",
      recipientName: "Ana",
    }, {
      queue,
      getPreferences: vi.fn().mockResolvedValue({
        teamInvites: false,
        tournamentUpdates: true,
        checkinReminders: true,
      }),
    });

    expect(queue).not.toHaveBeenCalled();
  });
});
