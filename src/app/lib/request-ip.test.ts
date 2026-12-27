import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { headers } = vi.hoisted(() => ({ headers: vi.fn() }));
vi.mock("next/headers", () => ({ headers }));

import { requestIp } from "./request-ip";

function withHeaders(values: Record<string, string>) {
  headers.mockResolvedValue(new Headers(values));
}

beforeEach(() => headers.mockReset());
afterEach(() => vi.unstubAllEnvs());

describe("requestIp", () => {
  it("ignores a client-sent Vercel header on Netlify", async () => {
    vi.stubEnv("VERCEL", "");
    withHeaders({
      "x-vercel-forwarded-for": "9.9.9.9",
      "x-nf-client-connection-ip": "203.0.113.10",
      "x-forwarded-for": "1.1.1.1",
    });
    expect(await requestIp()).toBe("203.0.113.10");
  });

  it("prefers the proxy-written header over anything the client sent", async () => {
    vi.stubEnv("VERCEL", "1");
    withHeaders({
      "x-vercel-forwarded-for": "203.0.113.10",
      "x-forwarded-for": "1.1.1.1",
      "x-real-ip": "2.2.2.2",
    });
    expect(await requestIp()).toBe("203.0.113.10");
  });

  it("ignores a spoofed prefix in x-forwarded-for", async () => {
    // A client that sends its own `x-forwarded-for: 9.9.9.9` gets that value
    // prepended, not replaced. Taking the leftmost entry would hand out a fresh
    // rate-limit bucket on demand.
    withHeaders({ "x-forwarded-for": "9.9.9.9, 203.0.113.10" });
    expect(await requestIp()).toBe("203.0.113.10");
  });

  it("falls back to x-real-ip, then to a constant", async () => {
    withHeaders({ "x-real-ip": "203.0.113.11" });
    expect(await requestIp()).toBe("203.0.113.11");

    withHeaders({});
    expect(await requestIp()).toBe("unknown");
  });
});
