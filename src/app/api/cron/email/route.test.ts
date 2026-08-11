import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const previousSecret = process.env.CRON_SECRET;

afterEach(() => {
  process.env.CRON_SECRET = previousSecret;
});

describe("email cron route", () => {
  it("rejects requests without the configured bearer secret", async () => {
    process.env.CRON_SECRET = "cron-secret-value";
    const response = await GET(new Request("https://blghub.md/api/cron/email"));
    expect(response.status).toBe(401);
  });
});
