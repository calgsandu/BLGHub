import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("faceit OAuth origin", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    vi.resetModules();
  });

  it("uses NEXT_PUBLIC_SITE_URL when set so redirect_uri matches the FACEIT client", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://localhost:3000/";
    const { oauthOrigin } = await import("./faceitOAuth");

    expect(oauthOrigin("http://localhost:3000")).toBe("https://localhost:3000");
  });

  it("falls back to the request origin when no canonical site URL is configured", async () => {
    const { oauthOrigin } = await import("./faceitOAuth");

    expect(oauthOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("faceit authorizeUrl", () => {
  afterEach(() => {
    delete process.env.FACEIT_OAUTH_CLIENT_ID;
  });

  it("asks FACEIT to redirect the current OAuth window back to our callback", async () => {
    process.env.FACEIT_OAUTH_CLIENT_ID = "client-id";
    const { authorizeUrl } = await import("./faceitOAuth");
    const url = new URL(authorizeUrl("https://localhost:3000", "state", "challenge"));

    expect(url.searchParams.get("redirect_popup")).toBe("true");
  });
});
