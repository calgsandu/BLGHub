import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

const previousSecret = process.env.RESEND_WEBHOOK_SECRET;

afterEach(() => {
  process.env.RESEND_WEBHOOK_SECRET = previousSecret;
});

describe("Resend webhook route", () => {
  it("rejects requests without signature headers", async () => {
    process.env.RESEND_WEBHOOK_SECRET = "whsec_test";
    const response = await POST(new Request("https://blghub.md/api/webhooks/resend", {
      method: "POST",
      body: JSON.stringify({ type: "email.sent" }),
    }));
    expect(response.status).toBe(400);
  });
});
