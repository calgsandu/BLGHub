import type { ReactElement } from "react";
import { Resend } from "resend";
import { getEmailConfig, type EmailConfig } from "./config";

export type ProviderMessage = {
  to: string;
  subject: string;
  react: ReactElement;
  text: string;
  replyTo?: string;
};

export type EmailProvider = {
  send(message: ProviderMessage, idempotencyKey: string): Promise<{ id: string }>;
};

export type NewsletterContacts = {
  upsertConfirmed(email: string): Promise<{ id: string }>;
};

export class EmailConfigurationError extends Error {
  constructor(message = "Email delivery is not configured") {
    super(message);
    this.name = "EmailConfigurationError";
  }
}

export function createResendEmailProvider(config: EmailConfig = getEmailConfig()): EmailProvider {
  return {
    async send(message, idempotencyKey) {
      if (!config.apiKey || !config.from) throw new EmailConfigurationError();

      const resend = new Resend(config.apiKey);
      const response = await resend.emails.send(
        {
          from: config.from,
          to: message.to,
          replyTo: message.replyTo || config.replyTo,
          subject: message.subject,
          react: message.react,
          text: message.text,
        },
        { idempotencyKey },
      );

      if (response.error || !response.data?.id) {
        // Doar codul: mesajul poate conține adrese de email.
        throw new Error(`Resend rejected the email request (${response.error?.name ?? "no id"})`);
      }

      return { id: response.data.id };
    },
  };
}

export function createResendNewsletterContacts(config: EmailConfig = getEmailConfig()): NewsletterContacts {
  return {
    async upsertConfirmed(email) {
      if (!config.apiKey) throw new EmailConfigurationError();

      const resend = new Resend(config.apiKey);
      const existing = await resend.contacts.get(email);

      if (existing.data) {
        const updated = await resend.contacts.update({ email, unsubscribed: false });
        if (updated.error || !updated.data?.id) throw new Error("Resend rejected the contact update");

        if (config.segmentId) {
          const segment = await resend.contacts.segments.add({ email, segmentId: config.segmentId });
          if (segment.error) throw new Error("Resend rejected the segment update");
        }
        if (config.topicId) {
          const topic = await resend.contacts.topics.update({
            email,
            topics: [{ id: config.topicId, subscription: "opt_in" }],
          });
          if (topic.error) throw new Error("Resend rejected the topic update");
        }

        return { id: updated.data.id };
      }

      if (existing.error?.name !== "not_found") throw new Error("Resend contact lookup failed");

      const created = await resend.contacts.create({
        email,
        unsubscribed: false,
        segments: config.segmentId ? [{ id: config.segmentId }] : undefined,
        topics: config.topicId
          ? [{ id: config.topicId, subscription: "opt_in" }]
          : undefined,
      });
      if (created.error || !created.data?.id) throw new Error("Resend rejected the contact creation");

      return { id: created.data.id };
    },
  };
}
