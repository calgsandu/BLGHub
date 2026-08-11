import { afterEach, describe, expect, it } from "vitest";
import { oauthOrigin } from "./oauth-origin";

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("oauthOrigin", () => {
  it("pins the canonical origin even when the request arrives on a deploy hostname", () => {
    // Every `vercel deploy` serves production on a second hostname too. Building
    // the redirect URI from that would hand the provider a URI nobody can
    // pre-register, and the provider rejects it as invalid.
    process.env.NEXT_PUBLIC_SITE_URL = "https://blghub-nine.vercel.app";

    expect(oauthOrigin("https://blghub-e3vyvztjd-calugareanu-sandu.vercel.app"))
      .toBe("https://blghub-nine.vercel.app");
  });

  it("keeps only the origin when the configured value carries a path", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://blghub-nine.vercel.app/cont/";

    expect(oauthOrigin("http://localhost:3000")).toBe("https://blghub-nine.vercel.app");
  });

  it("falls back to the request origin when unset or unparseable", () => {
    expect(oauthOrigin("https://localhost:3000")).toBe("https://localhost:3000");

    process.env.NEXT_PUBLIC_SITE_URL = "nu-e-un-url";
    expect(oauthOrigin("https://localhost:3000")).toBe("https://localhost:3000");
  });
});
