import { describe, expect, it } from "vitest";
import { getTableColumns } from "drizzle-orm";
import { createOpaqueToken, hashOpaqueToken } from "./token";
import { retryDelayMs } from "./retry";
import { emailOutbox, newsletterSubscriptions } from "../db/schema";

describe("email primitives", () => {
  it("creates opaque tokens and only stores stable SHA-256 digests", () => {
    const token = createOpaqueToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashOpaqueToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashOpaqueToken(token)).toBe(hashOpaqueToken(token));
  });

  it("backs off deterministically and caps at one hour", () => {
    expect([1, 2, 3, 10].map(retryDelayMs)).toEqual([
      60_000,
      300_000,
      1_800_000,
      3_600_000,
    ]);
  });

  it("exposes unique subscription and outbox fields", () => {
    expect(Object.keys(getTableColumns(newsletterSubscriptions))).toContain(
      "confirmationTokenHash",
    );
    expect(Object.keys(getTableColumns(emailOutbox))).toContain(
      "idempotencyKey",
    );
  });
});
