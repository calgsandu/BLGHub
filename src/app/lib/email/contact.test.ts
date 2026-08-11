import { describe, expect, it, vi } from "vitest";
import { submitContactMessage, type ContactRepository } from "./contact";

const valid = {
  name: "Ana",
  email: "ana@example.com",
  topic: "Suport jucător",
  message: "Am nevoie de ajutor cu profilul meu.",
};

describe("contact email flow", () => {
  it("persists the message and queues exactly two different emails", async () => {
    const repo: ContactRepository = {
      insert: vi.fn().mockResolvedValue({ id: 42 }),
      linkOutbox: vi.fn().mockResolvedValue(undefined),
    };
    const queue = vi.fn()
      .mockResolvedValueOnce({ id: 11, inserted: true })
      .mockResolvedValueOnce({ id: 12, inserted: true });

    const result = await submitContactMessage(valid, { ip: "203.0.113.10" }, {
      repo,
      queue,
      rateLimit: vi.fn().mockResolvedValue(true),
      now: new Date("2026-07-20T10:00:00Z"),
      contactTo: "hello@blghub.md",
    });

    expect(result).toEqual({ ok: true });
    expect(repo.insert).toHaveBeenCalledOnce();
    expect(queue.mock.calls.map(([mail]) => mail.kind)).toEqual(["contact-notification", "contact-received"]);
  });

  it("silently accepts a filled honeypot without persisting", async () => {
    const repo: ContactRepository = {
      insert: vi.fn(),
      linkOutbox: vi.fn(),
    };

    expect(await submitContactMessage(
      { ...valid, website: "spam.example" },
      { ip: "203.0.113.10" },
      { repo, queue: vi.fn(), rateLimit: vi.fn() },
    )).toEqual({ ok: true });
    expect(repo.insert).not.toHaveBeenCalled();
  });
});
