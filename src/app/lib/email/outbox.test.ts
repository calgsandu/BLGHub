import { describe, expect, it, vi } from "vitest";
import { enqueueEmail, type EmailProvider, type OutboxRecord, type OutboxRepository } from "./outbox";

function memoryOutboxRepository(): OutboxRepository & { items: OutboxRecord[] } {
  const items: OutboxRecord[] = [];

  return {
    items,
    async insert(input, now) {
      const existing = items.find((item) => item.idempotencyKey === input.idempotencyKey);
      if (existing) return { item: existing, inserted: false };
      const item: OutboxRecord = {
        id: items.length + 1,
        ...input,
        status: "pending",
        attempts: 0,
        nextAttemptAt: now,
        lastError: null,
        resendEmailId: null,
      };
      items.push(item);
      return { item, inserted: true };
    },
    async getById(id) {
      return items.find((item) => item.id === id) ?? null;
    },
    async claim() {
      return [];
    },
    async markSent(id, resendEmailId) {
      const item = items.find((candidate) => candidate.id === id)!;
      item.status = "sent";
      item.resendEmailId = resendEmailId;
    },
    async markRetry(id, attempts, nextAttemptAt, lastError) {
      const item = items.find((candidate) => candidate.id === id)!;
      item.status = "pending";
      item.attempts = attempts;
      item.nextAttemptAt = nextAttemptAt;
      item.lastError = lastError;
    },
    async markFailed(id, attempts, lastError) {
      const item = items.find((candidate) => candidate.id === id)!;
      item.status = "failed";
      item.attempts = attempts;
      item.lastError = lastError;
    },
  };
}

const input = {
  kind: "welcome" as const,
  recipient: "player@example.com",
  payload: { name: "Ana", accountUrl: "https://blghub.md/cont" },
  idempotencyKey: "welcome:user-1",
};

describe("email outbox", () => {
  it("deduplicates business events and persists the provider id", async () => {
    const repo = memoryOutboxRepository();
    const provider: EmailProvider = { send: vi.fn().mockResolvedValue({ id: "re_1" }) };

    const first = await enqueueEmail(input, { repo, provider, sendNow: true });
    const second = await enqueueEmail(input, { repo, provider, sendNow: true });

    expect(first.inserted).toBe(true);
    expect(second.inserted).toBe(false);
    expect(provider.send).toHaveBeenCalledTimes(1);
    expect(repo.items[0]).toMatchObject({ status: "sent", resendEmailId: "re_1" });
  });

  it("keeps a failed send pending with deterministic backoff", async () => {
    const repo = memoryOutboxRepository();
    const provider: EmailProvider = { send: vi.fn().mockRejectedValue(new Error("timeout with private details")) };
    const now = new Date("2026-07-20T10:00:00Z");

    await enqueueEmail(input, { repo, provider, sendNow: true, now });

    expect(repo.items[0]).toMatchObject({ status: "pending", attempts: 1, lastError: "Provider unavailable" });
    expect(repo.items[0].nextAttemptAt.toISOString()).toBe("2026-07-20T10:01:00.000Z");
  });
});
