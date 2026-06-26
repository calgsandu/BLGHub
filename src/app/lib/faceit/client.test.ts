import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

describe("faceit client", () => {
  beforeEach(() => {
    process.env.FACEIT_API_KEY = "test-key";
    vi.resetModules();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.FACEIT_API_KEY;
  });

  it("faceitConfigured reflects env", async () => {
    const mod = await import("./client");
    expect(mod.faceitConfigured()).toBe(true);
  });

  it("getPlayer hits the right URL with Bearer auth", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ player_id: "x", nickname: "n" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { getPlayer } = await import("./client");
    const p = await getPlayer("x");
    expect(p?.nickname).toBe("n");
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe("https://open.faceit.com/data/v4/players/x");
    expect((opts.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });

  it("returns null on non-200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    const { getPlayer } = await import("./client");
    expect(await getPlayer("x")).toBeNull();
  });

  it("flattens + de-dupes roster members", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            { roster: [{ player_id: "a", nickname: "A" }, { player_id: "b", nickname: "B" }] },
            { roster: [{ player_id: "a", nickname: "A" }] },
          ],
        }),
      }),
    );
    const { getRosterMembers } = await import("./client");
    const m = await getRosterMembers("champ1");
    expect(m.map((x) => x.player_id).sort()).toEqual(["a", "b"]);
  });
});
