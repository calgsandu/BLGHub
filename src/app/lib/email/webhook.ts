import { eq, inArray, or } from "drizzle-orm";
import { Resend, type WebhookEventPayload } from "resend";
import {
  emailOutbox,
  emailWebhookEvents,
  newsletterSubscriptions,
} from "../db/schema";
import { getEmailConfig } from "./config";

type ContactProjection = { id: string; email: string; unsubscribed: boolean };

export type WebhookRepository = {
  insertWebhookEvent(input: {
    svixId: string;
    type: string;
    resendEmailId: string | null;
    resendContactId: string | null;
    providerCreatedAt: Date;
  }): Promise<boolean>;
  updateDelivery(event: WebhookEventPayload): Promise<void>;
  suppressRecipients(emails: string[]): Promise<void>;
  updateContactSubscription(contact: ContactProjection): Promise<void>;
};

export const databaseWebhookRepository: WebhookRepository = {
  async insertWebhookEvent(input) {
    const { db } = await import("../db");
    const [inserted] = await db
      .insert(emailWebhookEvents)
      .values(input)
      .onConflictDoNothing({ target: emailWebhookEvents.svixId })
      .returning({ id: emailWebhookEvents.id });
    return Boolean(inserted);
  },

  async updateDelivery(event) {
    if (!("email_id" in event.data)) return;
    const { db } = await import("../db");
    const failed = ["email.failed", "email.bounced", "email.complained", "email.suppressed"].includes(event.type);
    const delayed = event.type === "email.delivery_delayed";

    await db
      .update(emailOutbox)
      .set({
        status: failed ? "failed" : "sent",
        lastError: failed
          ? `Provider reported ${event.type}`
          : delayed
            ? "Provider reported delayed delivery"
            : null,
        updatedAt: new Date(event.created_at),
      })
      .where(eq(emailOutbox.resendEmailId, event.data.email_id));
  },

  async suppressRecipients(emails) {
    if (emails.length === 0) return;
    const { db } = await import("../db");
    await db
      .update(newsletterSubscriptions)
      .set({ status: "suppressed", updatedAt: new Date() })
      .where(inArray(newsletterSubscriptions.email, emails.map((email) => email.toLowerCase())));
  },

  async updateContactSubscription(contact) {
    const { db } = await import("../db");
    await db
      .update(newsletterSubscriptions)
      .set({
        status: contact.unsubscribed ? "unsubscribed" : "active",
        unsubscribedAt: contact.unsubscribed ? new Date() : null,
        resendContactId: contact.id,
        updatedAt: new Date(),
      })
      .where(or(
        eq(newsletterSubscriptions.resendContactId, contact.id),
        eq(newsletterSubscriptions.email, contact.email.toLowerCase()),
      ));
  },
};

export async function projectResendEvent(
  event: WebhookEventPayload,
  metadata: { svixId: string },
  dependencies: { repo?: WebhookRepository } = {},
): Promise<{ duplicate: boolean }> {
  const repo = dependencies.repo ?? databaseWebhookRepository;
  const resendEmailId = "email_id" in event.data ? event.data.email_id : null;
  const resendContactId = "id" in event.data && event.type.startsWith("contact.") ? event.data.id : null;
  const inserted = await repo.insertWebhookEvent({
    svixId: metadata.svixId,
    type: event.type,
    resendEmailId,
    resendContactId,
    providerCreatedAt: new Date(event.created_at),
  });
  if (!inserted) return { duplicate: true };

  if (event.type.startsWith("email.")) {
    await repo.updateDelivery(event);
    if (["email.bounced", "email.complained", "email.suppressed"].includes(event.type) && "to" in event.data) {
      await repo.suppressRecipients(event.data.to);
    }
  }

  if (event.type === "contact.created" || event.type === "contact.updated") {
    await repo.updateContactSubscription({
      id: event.data.id,
      email: event.data.email,
      unsubscribed: event.data.unsubscribed,
    });
  } else if (event.type === "contact.deleted") {
    await repo.updateContactSubscription({
      id: event.data.id,
      email: event.data.email,
      unsubscribed: true,
    });
  }

  return { duplicate: false };
}

export function verifyResendWebhook(
  payload: string,
  headers: { id: string; timestamp: string; signature: string },
): WebhookEventPayload {
  const config = getEmailConfig();
  if (!config.webhookSecret) throw new Error("Webhook verification is not configured");
  const resend = new Resend(config.apiKey || undefined);
  return resend.webhooks.verify({ payload, headers, webhookSecret: config.webhookSecret });
}
