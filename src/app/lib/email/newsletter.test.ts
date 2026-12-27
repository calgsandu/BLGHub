import { describe, expect, it, vi } from "vitest";
import {
  confirmNewsletterSubscription,
  requestNewsletterSubscription,
  type NewsletterRepository,
} from "./newsletter";

function memoryNewsletterRepository(): NewsletterRepository & { subscription: Record<string, unknown> | null } {
  const state: { subscription: Record<string, unknown> | null } = { subscription: null };

  return {
    get subscription() {
      return state.subscription;
    },
    set subscription(value) {
      state.subscription = value;
    },
    async findByEmail(email) {
      if (state.subscription?.email !== email) return null;
      return state.subscription as never;
    },
    async savePending(data) {
      state.subscription = { id: 1, status: "pending", resendContactId: null, ...data };
      return state.subscription as never;
    },
    async findByTokenHash(tokenHash) {
      if (state.subscription?.confirmationTokenHash !== tokenHash) return null;
      return state.subscription as never;
    },
    async activate(id, tokenHash, now, resendContactId) {
      if (state.subscription?.id !== id || state.subscription?.confirmationTokenHash !== tokenHash) return null;
      state.subscription = {
        ...state.subscription,
        status: "active",
        consentedAt: now,
        confirmationTokenHash: null,
        confirmationExpiresAt: null,
        resendContactId,
      };
      return state.subscription as never;
    },
  };
}

describe("newsletter double opt-in", () => {
  it("stores only a token hash and queues confirmation", async () => {
    const repo = memoryNewsletterRepository();
    const queue = vi.fn().mockResolvedValue({ id: 1, inserted: true });
    const capturedToken = "a".repeat(43);

    const result = await requestNewsletterSubscription(
      " Player@Example.com ",
      { ip: "203.0.113.10", source: "homepage" },
      {
        repo,
        queue,
        createToken: () => capturedToken,
        rateLimit: vi.fn().mockResolvedValue(true),
        now: new Date("2026-07-20T10:00:00Z"),
      },
    );

    expect(result).toEqual({ ok: true });
    expect(repo.subscription).toMatchObject({ email: "player@example.com", status: "pending" });
    expect(repo.subscription?.confirmationTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(repo.subscription?.confirmationTokenHash).not.toBe(capturedToken);
    expect(queue).toHaveBeenCalledWith(expect.objectContaining({
      kind: "newsletter-confirmation",
      recipient: "player@example.com",
    }));
  });

  it("never writes again to an address that bounced or reported us as spam", async () => {
    const repo = memoryNewsletterRepository();
    repo.subscription = { id: 1, email: "player@example.com", status: "suppressed" };
    const queue = vi.fn();

    await requestNewsletterSubscription("player@example.com", {}, { repo, queue, rateLimit: vi.fn().mockResolvedValue(true) });

    expect(queue).not.toHaveBeenCalled();
    expect(repo.subscription).toMatchObject({ status: "suppressed" });
  });

  it("creates the Resend contact only after one-time confirmation", async () => {
    const repo = memoryNewsletterRepository();
    const contacts = { upsertConfirmed: vi.fn().mockResolvedValue({ id: "contact_1" }) };
    const capturedToken = "b".repeat(43);
    const dependencies = {
      repo,
      contacts,
      queue: vi.fn().mockResolvedValue({ id: 1, inserted: true }),
      createToken: () => capturedToken,
      rateLimit: vi.fn().mockResolvedValue(true),
      now: new Date("2026-07-20T10:00:00Z"),
    };

    await requestNewsletterSubscription("player@example.com", { ip: "203.0.113.10" }, dependencies);

    expect(await confirmNewsletterSubscription(capturedToken, dependencies)).toEqual({ status: "confirmed" });
    expect(contacts.upsertConfirmed).toHaveBeenCalledWith("player@example.com");
    expect(repo.subscription?.confirmationTokenHash).toBeNull();
    expect(await confirmNewsletterSubscription(capturedToken, dependencies)).toEqual({ status: "invalid" });
    expect(contacts.upsertConfirmed).toHaveBeenCalledTimes(1);
  });
});
