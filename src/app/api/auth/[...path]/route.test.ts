import { beforeEach, describe, expect, it, vi } from "vitest";

const { upstream, checkPublicRateLimit } = vi.hoisted(() => ({
  upstream: vi.fn(),
  checkPublicRateLimit: vi.fn(),
}));

vi.mock("../../../lib/auth/server", () => ({
  auth: { handler: () => ({ GET: upstream, POST: upstream }) },
}));
vi.mock("../../../lib/email/rate-limit", () => ({ checkPublicRateLimit }));
vi.mock("../../../lib/request-ip", () => ({ requestIp: async () => "203.0.113.10" }));

import { GET, POST } from "./route";

function call(method: "GET" | "POST", path: string) {
  const request = new Request(`https://blghub.md/api/auth/${path}`, { method });
  return (method === "GET" ? GET : POST)(request, { params: Promise.resolve({ path: path.split("/") }) });
}

beforeEach(() => {
  vi.clearAllMocks();
  upstream.mockResolvedValue(new Response("{}"));
  checkPublicRateLimit.mockResolvedValue(true);
});

describe("/api/auth proxy", () => {
  it("forwards what the browser client uses", async () => {
    await call("GET", "get-session");
    await call("POST", "sign-in/social");
    await call("POST", "sign-out");
    await call("POST", "change-password");
    expect(upstream).toHaveBeenCalledTimes(4);
  });

  it.each([
    ["POST", "sign-in/email"],
    ["POST", "sign-up/email"],
    ["POST", "request-password-reset"],
    ["POST", "send-verification-email"],
    ["GET", "admin/list-users"],
    ["POST", "admin/set-role"],
    ["POST", "organization/create"],
    ["POST", "get-session"],
  ] as const)("refuses %s %s", async (method, path) => {
    expect((await call(method, path)).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("stops password guessing through an open session", async () => {
    checkPublicRateLimit.mockResolvedValue(false);
    expect((await call("POST", "change-password")).status).toBe(429);
    expect(upstream).not.toHaveBeenCalled();
  });
});
