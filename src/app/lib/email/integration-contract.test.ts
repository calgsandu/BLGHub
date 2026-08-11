import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("email integration contract", () => {
  it("contains no simulated newsletter, contact, or dead reset behavior", () => {
    expect(read("src/app/components/Newsletter.tsx")).toContain("subscribeNewsletterAction");
    expect(read("src/app/contact/ContactForm.tsx")).toContain("submitContactAction");
    expect(read("src/app/autentificare/LoginForm.tsx")).not.toContain('href="#"');
  });

  it("documents every private email variable and never exposes Resend keys publicly", () => {
    const env = read(".env.example");
    for (const name of [
      "RESEND_API_KEY",
      "RESEND_FROM_NAME",
      "RESEND_FROM_EMAIL",
      "RESEND_REPLY_TO",
      "CONTACT_TO_EMAIL",
      "RESEND_WEBHOOK_SECRET",
      "RESEND_NEWSLETTER_SEGMENT_ID",
      "RESEND_NEWSLETTER_TOPIC_ID",
      "CRON_SECRET",
    ]) {
      expect(env).toContain(`${name}=`);
    }
    expect(env).not.toContain("NEXT_PUBLIC_RESEND");
  });

  it("includes an operational Resend and Neon Auth runbook", () => {
    const readme = read("README.md");
    expect(readme).toContain("## Email: Resend + React Email");
    expect(readme).toContain("onboarding@resend.dev");
    expect(readme).toContain("Neon Auth");
    expect(readme).toContain("/api/webhooks/resend");
  });
});
