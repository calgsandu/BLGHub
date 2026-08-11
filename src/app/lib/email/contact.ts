import { eq } from "drizzle-orm";
import { contactMessages } from "../db/schema";
import { getEmailConfig } from "./config";
import { enqueueEmail } from "./outbox";
import { checkPublicRateLimit } from "./rate-limit";
import type { EmailKind, EmailQueueInput } from "./types";
import { CONTACT_TOPICS } from "./contact-constants";

export type ContactField = "name" | "email" | "topic" | "message";
export type ContactFieldErrors = Partial<Record<ContactField, string>>;

type ContactInput = {
  name: string;
  email: string;
  topic: string;
  message: string;
  website?: string;
};

export type ContactRepository = {
  insert(input: Omit<ContactInput, "website"> & { now: Date }): Promise<{ id: number }>;
  linkOutbox(messageId: number, notificationOutboxId: number, acknowledgmentOutboxId: number, now: Date): Promise<void>;
};

export const databaseContactRepository: ContactRepository = {
  async insert(input) {
    const { db } = await import("../db");
    const [message] = await db
      .insert(contactMessages)
      .values({
        name: input.name,
        email: input.email,
        topic: input.topic,
        message: input.message,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: contactMessages.id });
    return message;
  },

  async linkOutbox(messageId, notificationOutboxId, acknowledgmentOutboxId, now) {
    const { db } = await import("../db");
    await db
      .update(contactMessages)
      .set({
        notificationOutboxId,
        acknowledgmentOutboxId,
        status: "notified",
        updatedAt: now,
      })
      .where(eq(contactMessages.id, messageId));
  },
};

type QueueEmail = <K extends EmailKind>(input: EmailQueueInput<K>) => Promise<{ id: number; inserted: boolean }>;

type ContactDependencies = {
  repo?: ContactRepository;
  queue?: QueueEmail;
  rateLimit?: typeof checkPublicRateLimit;
  now?: Date;
  contactTo?: string;
};

function validateContact(input: ContactInput): { value: Omit<ContactInput, "website">; fieldErrors: ContactFieldErrors } {
  const value = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    topic: input.topic.trim(),
    message: input.message.trim(),
  };
  const fieldErrors: ContactFieldErrors = {};

  if (value.name.length < 2 || value.name.length > 100) fieldErrors.name = "Introdu un nume între 2 și 100 de caractere.";
  if (!/^\S+@\S+\.\S+$/.test(value.email) || value.email.length > 320) fieldErrors.email = "Introdu o adresă de email validă.";
  if (!CONTACT_TOPICS.includes(value.topic as (typeof CONTACT_TOPICS)[number])) fieldErrors.topic = "Alege un subiect valid.";
  if (value.message.length < 10 || value.message.length > 4_000) fieldErrors.message = "Mesajul trebuie să aibă între 10 și 4000 de caractere.";

  return { value, fieldErrors };
}

export async function submitContactMessage(
  input: ContactInput,
  context: { ip?: string },
  dependencies: ContactDependencies = {},
): Promise<{ ok: true } | { ok: false; fieldErrors: ContactFieldErrors }> {
  if (input.website?.trim()) return { ok: true };

  const { value, fieldErrors } = validateContact(input);
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  const now = dependencies.now ?? new Date();
  const rateLimit = dependencies.rateLimit ?? checkPublicRateLimit;
  const allowed = await rateLimit({
    scope: "contact",
    identifiers: [value.email, context.ip ?? "unknown"],
    limit: 3,
    windowMs: 30 * 60_000,
    now,
  });
  if (!allowed) return { ok: true };

  const repo = dependencies.repo ?? databaseContactRepository;
  const stored = await repo.insert({ ...value, now });
  const queue = dependencies.queue ?? enqueueEmail;
  const contactTo = dependencies.contactTo ?? getEmailConfig().contactTo;

  const notification = await queue({
    kind: "contact-notification",
    recipient: contactTo,
    payload: value,
    idempotencyKey: `contact-notification:${stored.id}`,
  });
  const acknowledgment = await queue({
    kind: "contact-received",
    recipient: value.email,
    payload: { name: value.name, topic: value.topic },
    idempotencyKey: `contact-received:${stored.id}`,
  });

  await repo.linkOutbox(stored.id, notification.id, acknowledgment.id, now);
  return { ok: true };
}
