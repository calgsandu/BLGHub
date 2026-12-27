import { and, eq, inArray, lte, or } from "drizzle-orm";
import { Resend, type WebhookEventPayload } from "resend";
import {
  emailOutbox,
  emailWebhookEvents,
  newsletterSubscriptions,
} from "../db/schema";
import { getEmailConfig } from "./config";

type ContactProjection = { id: string; email: string; unsubscribed: boolean };

export type WebhookRepository = {
  isProcessed(svixId: string): Promise<boolean>;
  insertWebhookEvent(input: {
    svixId: string;
    type: string;
    resendEmailId: string | null;
    resendContactId: string | null;
    providerCreatedAt: Date;
  }): Promise<void>;
  updateDelivery(event: WebhookEventPayload): Promise<void>;
  suppressRecipients(emails: string[]): Promise<void>;
  updateContactSubscription(contact: ContactProjection): Promise<void>;
};

export const databaseWebhookRepository: WebhookRepository = {
  async isProcessed(svixId) {
    const { db } = await import("../db");
    const [row] = await db
      .select({ id: emailWebhookEvents.id })
      .from(emailWebhookEvents)
      .where(eq(emailWebhookEvents.svixId, svixId))
      .limit(1);
    return Boolean(row);
  },

  async insertWebhookEvent(input) {
    const { db } = await import("../db");
    await db.insert(emailWebhookEvents).values(input).onConflictDoNothing({ target: emailWebhookEvents.svixId });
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
      // Evenimentele pot sosi pe sărite: un „sent” întârziat nu acoperă un „bounced”.
      .where(and(eq(emailOutbox.resendEmailId, event.data.email_id), lte(emailOutbox.updatedAt, new Date(event.created_at))));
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
  if (await repo.isProcessed(metadata.svixId)) return { duplicate: true };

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

  // Abia la urmă: dacă o scriere de mai sus pică, Resend retrimite evenimentul și
  // nu trebuie să-l găsească deja bifat. Scrierile se pot repeta fără efect.
  await repo.insertWebhookEvent({
    svixId: metadata.svixId,
    type: event.type,
    resendEmailId,
    resendContactId,
    providerCreatedAt: new Date(event.created_at),
  });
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
