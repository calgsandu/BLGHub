export type EmailConfig = {
  apiKey: string;
  from: string;
  replyTo: string;
  contactTo: string;
  siteUrl: string;
  webhookSecret: string;
  segmentId: string;
  topicId: string;
};

export function getEmailConfig(): EmailConfig {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || "onboarding@resend.dev";
  const fromName = process.env.RESEND_FROM_NAME?.trim() || "BLG Hub";
  const replyTo = process.env.RESEND_REPLY_TO?.trim() || fromEmail;

  return {
    apiKey,
    from: `${fromName} <${fromEmail}>`,
    replyTo,
    contactTo: process.env.CONTACT_TO_EMAIL?.trim() || replyTo,
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
    webhookSecret: process.env.RESEND_WEBHOOK_SECRET?.trim() ?? "",
    segmentId: process.env.RESEND_NEWSLETTER_SEGMENT_ID?.trim() ?? "",
    topicId: process.env.RESEND_NEWSLETTER_TOPIC_ID?.trim() ?? "",
  };
}
