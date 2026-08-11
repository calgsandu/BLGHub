import { render } from "react-email";
import { describe, expect, it } from "vitest";
import { buildEmailMessage } from "./catalogue";
import type { EmailConfig } from "./config";

const config: EmailConfig = {
  apiKey: "test",
  from: "BLG Hub <onboarding@resend.dev>",
  replyTo: "owner@example.com",
  contactTo: "owner@example.com",
  siteUrl: "https://blghub.md",
  webhookSecret: "",
  segmentId: "",
  topicId: "",
};

describe("email catalogue", () => {
  it("renders a newsletter confirmation with an absolute CTA", async () => {
    const message = buildEmailMessage(
      "newsletter-confirmation",
      { confirmationUrl: "https://blghub.md/newsletter/confirm?token=abc" },
      config,
    );

    const html = await render(message.react);

    expect(message.subject).toBe("Confirmă abonarea la BLG Hub");
    expect(html).toContain("https://blghub.md/newsletter/confirm?token=abc");
    expect(message.text).toContain("Confirmă abonarea");
  });

  it("renders rejection reasons as escaped text, never raw HTML", async () => {
    const message = buildEmailMessage(
      "registration-rejected",
      {
        name: "Ana",
        tournamentName: "BLG Cup",
        tournamentUrl: "https://blghub.md/turnee/blg",
        startsAt: null,
        reason: "<script>alert(1)</script>",
      },
      config,
    );

    const html = await render(message.react);

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});
