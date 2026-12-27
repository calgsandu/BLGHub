import { describe, expect, it, vi } from "vitest";
import { enqueueDueCheckinReminders } from "./reminders";

const at = (time: string) => new Date(`2026-07-20T${time}:00Z`);

async function kindsSent(now: Date, opensAt: Date, closesAt: Date) {
  const queue = vi.fn().mockResolvedValue(undefined);
  const count = await enqueueDueCheckinReminders(now, {
    loadDue: vi.fn().mockResolvedValue([{ registrationId: 31, checkinOpensAt: opensAt, checkinClosesAt: closesAt }]),
    queue,
  });
  expect(count).toBe(queue.mock.calls.length);
  return queue.mock.calls;
}

describe("check-in reminders", () => {
  it("announces the opening, then reminds once near the end, with stable window suffixes", async () => {
    // The default window: 60 to 15 minutes before the start.
    const [opens, closes] = [at("18:00"), at("18:45")];
    expect(await kindsSent(at("18:00"), opens, closes)).toEqual([["checkin-open", 31, opens.toISOString()]]);
    expect(await kindsSent(at("18:30"), opens, closes)).toEqual([["checkin-reminder", 31, closes.toISOString()]]);
  });

  it("keeps the reminder of a long window for its last hour", async () => {
    const [opens, closes] = [at("08:00"), at("18:00")];
    expect((await kindsSent(at("13:30"), opens, closes))[0][0]).toBe("checkin-open");
    expect((await kindsSent(at("17:00"), opens, closes))[0][0]).toBe("checkin-reminder");
  });
});
