import { and, eq } from "drizzle-orm";
import { newsletterSubscriptions } from "../db/schema";
import { getEmailConfig } from "./config";
import { enqueueEmail } from "./outbox";
import {
  createResendNewsletterContacts,
  type NewsletterContacts,
} from "./provider";
import { checkEmailAndIpLimit } from "./rate-limit";
import { createOpaqueToken, hashOpaqueToken } from "./token";
import type { EmailKind, EmailQueueInput } from "./types";

export type NewsletterRecord = {
  id: number;
  email: string;
  status: "pending" | "active" | "unsubscribed" | "suppressed";
  confirmationTokenHash: string | null;
  confirmationExpiresAt: Date | null;
  resendContactId: string | null;
};

export type NewsletterRepository = {
  findByEmail(email: string): Promise<NewsletterRecord | null>;
  savePending(input: {
    email: string;
    confirmationTokenHash: string;
    confirmationExpiresAt: Date;
    source: string;
    now: Date;
  }): Promise<NewsletterRecord>;
  findByTokenHash(tokenHash: string): Promise<NewsletterRecord | null>;
  activate(id: number, tokenHash: string, now: Date, resendContactId: string): Promise<NewsletterRecord | null>;
};

function toNewsletterRecord(row: typeof newsletterSubscriptions.$inferSelect): NewsletterRecord {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    confirmationTokenHash: row.confirmationTokenHash,
    confirmationExpiresAt: row.confirmationExpiresAt,
    resendContactId: row.resendContactId,
  };
}

export const databaseNewsletterRepository: NewsletterRepository = {
  async findByEmail(email) {
    const { db } = await import("../db");
    const [row] = await db
      .select()
      .from(newsletterSubscriptions)
      .where(eq(newsletterSubscriptions.email, email))
      .limit(1);
    return row ? toNewsletterRecord(row) : null;
  },

  async savePending(input) {
    const { db } = await import("../db");
    const [row] = await db
      .insert(newsletterSubscriptions)
      .values({
        email: input.email,
        status: "pending",
        confirmationTokenHash: input.confirmationTokenHash,
        confirmationExpiresAt: input.confirmationExpiresAt,
        source: input.source,
        updatedAt: input.now,
      })
      .onConflictDoUpdate({
        target: newsletterSubscriptions.email,
        set: {
          status: "pending",
          confirmationTokenHash: input.confirmationTokenHash,
          confirmationExpiresAt: input.confirmationExpiresAt,
          source: input.source,
          unsubscribedAt: null,
          updatedAt: input.now,
        },
      })
      .returning();
    return toNewsletterRecord(row);
  },

  async findByTokenHash(tokenHash) {
    const { db } = await import("../db");
    const [row] = await db
      .select()
      .from(newsletterSubscriptions)
      .where(eq(newsletterSubscriptions.confirmationTokenHash, tokenHash))
      .limit(1);
    return row ? toNewsletterRecord(row) : null;
  },

  async activate(id, tokenHash, now, resendContactId) {
    const { db } = await import("../db");
    const [row] = await db
      .update(newsletterSubscriptions)
      .set({
        status: "active",
        consentedAt: now,
        confirmationTokenHash: null,
        confirmationExpiresAt: null,
        unsubscribedAt: null,
        resendContactId,
        updatedAt: now,
      })
      .where(
        and(
          eq(newsletterSubscriptions.id, id),
          eq(newsletterSubscriptions.confirmationTokenHash, tokenHash),
          eq(newsletterSubscriptions.status, "pending"),
        ),
      )
      .returning();
    return row ? toNewsletterRecord(row) : null;
  },
};

type QueueEmail = <K extends EmailKind>(input: EmailQueueInput<K>) => Promise<{ id: number; inserted: boolean }>;
type RateLimit = typeof checkEmailAndIpLimit;

type NewsletterDependencies = {
  repo?: NewsletterRepository;
  contacts?: NewsletterContacts;
  queue?: QueueEmail;
  rateLimit?: RateLimit;
  createToken?: () => string;
  now?: Date;
};

export async function requestNewsletterSubscription(
  rawEmail: string,
  context: { ip?: string; source?: string },
  dependencies: NewsletterDependencies = {},
): Promise<{ ok: true }> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 320) return { ok: true };

  const repo = dependencies.repo ?? databaseNewsletterRepository;
  const rateLimit = dependencies.rateLimit ?? checkEmailAndIpLimit;
  const now = dependencies.now ?? new Date();
  const allowed = await rateLimit({
    scope: "newsletter",
    email,
    ip: context.ip ?? "unknown",
    now,
  });
  if (!allowed) return { ok: true };

  const existing = await repo.findByEmail(email);
  // „suppressed”: adresa a respins un email sau ne-a raportat ca spam. Nu-i mai scriem.
  if (existing?.status === "active" || existing?.status === "suppressed") return { ok: true };

  const token = (dependencies.createToken ?? createOpaqueToken)();
  const tokenHash = hashOpaqueToken(token);
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60_000);
  await repo.savePending({
    email,
    confirmationTokenHash: tokenHash,
    confirmationExpiresAt: expiresAt,
    source: context.source ?? "homepage",
    now,
  });

  const config = getEmailConfig();
  const queue = dependencies.queue ?? enqueueEmail;
  await queue({
    kind: "newsletter-confirmation",
    recipient: email,
    payload: {
      confirmationUrl: `${config.siteUrl}/newsletter/confirm?token=${encodeURIComponent(token)}`,
    },
    idempotencyKey: `newsletter-confirmation:${tokenHash}`,
  });

  return { ok: true };
}

export async function confirmNewsletterSubscription(
  token: string,
  dependencies: NewsletterDependencies = {},
): Promise<{ status: "confirmed" | "already-confirmed" | "invalid" | "expired" }> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { status: "invalid" };

  const repo = dependencies.repo ?? databaseNewsletterRepository;
  const now = dependencies.now ?? new Date();
  const tokenHash = hashOpaqueToken(token);
  const subscription = await repo.findByTokenHash(tokenHash);
  if (!subscription) return { status: "invalid" };
  if (subscription.status === "active") return { status: "already-confirmed" };
  if (!subscription.confirmationExpiresAt || subscription.confirmationExpiresAt.getTime() < now.getTime()) {
    return { status: "expired" };
  }

  const contacts = dependencies.contacts ?? createResendNewsletterContacts();
  const contact = await contacts.upsertConfirmed(subscription.email);
  const activated = await repo.activate(subscription.id, tokenHash, now, contact.id);
  if (!activated) return { status: "invalid" };

  return { status: "confirmed" };
}
