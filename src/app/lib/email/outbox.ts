import { and, eq, sql } from "drizzle-orm";
import { emailOutbox } from "../db/schema";
import { buildEmailMessage } from "./catalogue";
import { getEmailConfig } from "./config";
import { createResendEmailProvider, type EmailProvider } from "./provider";
import { retryDelayMs } from "./retry";
import type { EmailKind, EmailPayloadMap, EmailQueueInput } from "./types";

export type { EmailProvider } from "./provider";

export type OutboxStatus = "pending" | "processing" | "sent" | "failed" | "cancelled";

export type OutboxRecord = {
  id: number;
  kind: EmailKind;
  recipient: string;
  payload: EmailPayloadMap[EmailKind];
  idempotencyKey: string;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: Date;
  lastError: string | null;
  resendEmailId: string | null;
};

export type OutboxRepository = {
  insert(input: EmailQueueInput, now: Date): Promise<{ item: OutboxRecord; inserted: boolean }>;
  getById(id: number): Promise<OutboxRecord | null>;
  claim(limit: number, now: Date): Promise<OutboxRecord[]>;
  markSent(id: number, resendEmailId: string, now: Date): Promise<void>;
  markRetry(id: number, attempts: number, nextAttemptAt: Date, lastError: string, now: Date): Promise<void>;
  markFailed(id: number, attempts: number, lastError: string, now: Date): Promise<void>;
};

type RawOutboxRow = {
  id: number;
  kind: EmailKind;
  recipient: string;
  payload: EmailPayloadMap[EmailKind];
  idempotency_key: string;
  status: OutboxStatus;
  attempts: number;
  next_attempt_at: Date | string;
  last_error: string | null;
  resend_email_id: string | null;
};

function toOutboxRecord(row: {
  id: number;
  kind: EmailKind;
  recipient: string;
  payload: EmailPayloadMap[EmailKind];
  idempotencyKey: string;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: Date;
  lastError: string | null;
  resendEmailId: string | null;
}): OutboxRecord {
  return {
    id: row.id,
    kind: row.kind,
    recipient: row.recipient,
    payload: row.payload,
    idempotencyKey: row.idempotencyKey,
    status: row.status,
    attempts: row.attempts,
    nextAttemptAt: row.nextAttemptAt,
    lastError: row.lastError,
    resendEmailId: row.resendEmailId,
  };
}

function fromRawOutboxRow(row: RawOutboxRow): OutboxRecord {
  return {
    id: row.id,
    kind: row.kind,
    recipient: row.recipient,
    payload: row.payload,
    idempotencyKey: row.idempotency_key,
    status: row.status,
    attempts: row.attempts,
    nextAttemptAt: row.next_attempt_at instanceof Date ? row.next_attempt_at : new Date(row.next_attempt_at),
    lastError: row.last_error,
    resendEmailId: row.resend_email_id,
  };
}

export const databaseOutboxRepository: OutboxRepository = {
  async insert(input, now) {
    const { db } = await import("../db");
    const [inserted] = await db
      .insert(emailOutbox)
      .values({ ...input, nextAttemptAt: now })
      .onConflictDoNothing({ target: emailOutbox.idempotencyKey })
      .returning();

    if (inserted) return { item: toOutboxRecord(inserted), inserted: true };

    const [existing] = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (!existing) throw new Error("Outbox conflict could not be resolved");
    return { item: toOutboxRecord(existing), inserted: false };
  },

  async getById(id) {
    const { db } = await import("../db");
    const [item] = await db.select().from(emailOutbox).where(eq(emailOutbox.id, id)).limit(1);
    return item ? toOutboxRecord(item) : null;
  },

  async claim(limit, now) {
    const { db } = await import("../db");
    const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100);
    const result = await db.execute<RawOutboxRow>(sql`
      with candidates as (
        select id
        from ${emailOutbox}
        where
          (${emailOutbox.status} = 'pending' and ${emailOutbox.nextAttemptAt} <= ${now})
          or (${emailOutbox.status} = 'processing' and ${emailOutbox.updatedAt} <= ${new Date(now.getTime() - 10 * 60_000)})
        order by ${emailOutbox.nextAttemptAt} asc, ${emailOutbox.id} asc
        for update skip locked
        limit ${safeLimit}
      )
      update ${emailOutbox} as outbox
      set status = 'processing', updated_at = ${now}
      from candidates
      where outbox.id = candidates.id
      returning
        outbox.id,
        outbox.kind,
        outbox.recipient,
        outbox.payload,
        outbox.idempotency_key,
        outbox.status,
        outbox.attempts,
        outbox.next_attempt_at,
        outbox.last_error,
        outbox.resend_email_id
    `);
    return result.rows.map(fromRawOutboxRow);
  },

  async markSent(id, resendEmailId, now) {
    const { db } = await import("../db");
    await db
      .update(emailOutbox)
      .set({ status: "sent", resendEmailId, sentAt: now, updatedAt: now, lastError: null })
      .where(eq(emailOutbox.id, id));
  },

  async markRetry(id, attempts, nextAttemptAt, lastError, now) {
    const { db } = await import("../db");
    await db
      .update(emailOutbox)
      .set({ status: "pending", attempts, nextAttemptAt, lastError, updatedAt: now })
      .where(and(eq(emailOutbox.id, id), eq(emailOutbox.status, "processing")));
  },

  async markFailed(id, attempts, lastError, now) {
    const { db } = await import("../db");
    await db
      .update(emailOutbox)
      .set({ status: "failed", attempts, lastError, updatedAt: now })
      .where(eq(emailOutbox.id, id));
  },
};

type OutboxDependencies = {
  repo?: OutboxRepository;
  provider?: EmailProvider;
  sendNow?: boolean;
  now?: Date;
};

export async function enqueueEmail<K extends EmailKind>(
  input: EmailQueueInput<K>,
  dependencies: OutboxDependencies = {},
): Promise<{ id: number; inserted: boolean }> {
  const repo = dependencies.repo ?? databaseOutboxRepository;
  const provider = dependencies.provider ?? createResendEmailProvider();
  const now = dependencies.now ?? new Date();
  const result = await repo.insert(input as EmailQueueInput, now);

  if (result.inserted && dependencies.sendNow !== false) {
    await attemptEmail(result.item.id, { repo, provider, now });
  }

  return { id: result.item.id, inserted: result.inserted };
}

export async function attemptEmail(
  id: number,
  dependencies: Pick<OutboxDependencies, "repo" | "provider" | "now"> = {},
): Promise<"sent" | "pending" | "failed" | "skipped"> {
  const repo = dependencies.repo ?? databaseOutboxRepository;
  const provider = dependencies.provider ?? createResendEmailProvider();
  const now = dependencies.now ?? new Date();
  const item = await repo.getById(id);

  if (!item || !["pending", "processing"].includes(item.status)) return "skipped";

  try {
    const config = getEmailConfig();
    const message = buildEmailMessage(item.kind, item.payload, config);
    const sent = await provider.send(
      {
        to: item.recipient,
        subject: message.subject,
        react: message.react,
        text: message.text,
        replyTo: item.kind === "contact-notification"
          ? (item.payload as EmailPayloadMap["contact-notification"]).email
          : undefined,
      },
      item.idempotencyKey,
    );
    await repo.markSent(item.id, sent.id, now);
    return "sent";
  } catch (error) {
    console.error(`[email] ${item.kind} #${item.id}:`, (error as Error).message);
    const attempts = item.attempts + 1;
    const safeError = "Provider unavailable";
    if (attempts >= 5) {
      await repo.markFailed(item.id, attempts, safeError, now);
      return "failed";
    }
    const nextAttemptAt = new Date(now.getTime() + retryDelayMs(attempts));
    await repo.markRetry(item.id, attempts, nextAttemptAt, safeError, now);
    return "pending";
  }
}

export async function processEmailOutbox({
  limit = 25,
  now = new Date(),
  repo = databaseOutboxRepository,
  provider = createResendEmailProvider(),
}: {
  limit?: number;
  now?: Date;
  repo?: OutboxRepository;
  provider?: EmailProvider;
} = {}): Promise<{ claimed: number; sent: number; pending: number; failed: number }> {
  const claimed = await repo.claim(limit, now);
  // Sequential on purpose. Resend's default limit is 2 requests/second, so firing
  // the whole batch concurrently made most sends 429 — and attemptEmail cannot
  // tell "throttled" from "broken", so five collisions burned an email's retries
  // and marked it permanently failed. 25 serial sends fit a cron invocation.
  // ponytail: add a small concurrency window if the queue ever outgrows one run.
  const results: Awaited<ReturnType<typeof attemptEmail>>[] = [];
  for (const item of claimed) {
    results.push(await attemptEmail(item.id, { repo, provider, now }));
  }
  return {
    claimed: claimed.length,
    sent: results.filter((status) => status === "sent").length,
    pending: results.filter((status) => status === "pending").length,
    failed: results.filter((status) => status === "failed").length,
  };
}
