import { describe, expect, it, vi } from "vitest";
import { enqueueDueCheckinReminders } from "./reminders";

describe("check-in reminders", () => {
  it("queues open and one-hour reminder with stable window suffixes", async () => {
    const queue = vi.fn().mockResolvedValue(undefined);
    const now = new Date("2026-07-20T10:00:00Z");
    const opensAt = new Date("2026-07-20T09:00:00Z");
    const closesAt = new Date("2026-07-20T10:45:00Z");

    const count = await enqueueDueCheckinReminders(now, {
      loadDue: vi.fn().mockResolvedValue([{ registrationId: 31, checkinOpensAt: opensAt, checkinClosesAt: closesAt }]),
      queue,
    });

    expect(count).toBe(2);
    expect(queue).toHaveBeenNthCalledWith(1, "checkin-open", 31, opensAt.toISOString());
    expect(queue).toHaveBeenNthCalledWith(2, "checkin-reminder", 31, closesAt.toISOString());
  });
});
