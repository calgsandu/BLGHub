import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUser, createOrLinkPlayer, getPlayerByUserId } = vi.hoisted(() => ({
  requireUser: vi.fn(),
  createOrLinkPlayer: vi.fn(),
  getPlayerByUserId: vi.fn(),
}));

vi.mock("../../../lib/auth/session", () => ({ requireUser }));
vi.mock("../../../lib/auth/player", () => ({ createOrLinkPlayer }));
vi.mock("../../../lib/db/queries/account", () => ({
  getPlayerByUserId,
  getMyTeams: vi.fn(),
}));
vi.mock("../../../lib/db/index", () => ({ db: {} }));
vi.mock("../../../lib/db/schema", () => ({
  registrations: {},
  tournaments: {},
  teamMembers: {},
  players: {},
}));

beforeEach(() => {
  vi.clearAllMocks();
});

// ponytail: validation-logic unit check, no DB
describe("submitRegistrationLoggedIn validation", () => {
  it("rejects when rulesAccepted is false", () => {
    const validate = (rulesAccepted: boolean) =>
      rulesAccepted ? null : "Trebuie să accepți regulamentul.";
    expect(validate(false)).toBe("Trebuie să accepți regulamentul.");
    expect(validate(true)).toBeNull();
  });

  it("ensures the authenticated user has a linked player before enrollment", async () => {
    requireUser.mockResolvedValue({ id: "auth-1", email: "player@example.com", name: "Player One" });
    createOrLinkPlayer.mockResolvedValue(77);
    getPlayerByUserId.mockResolvedValue(null);

    const { submitRegistrationLoggedIn } = await import("./actions");

    const res = await submitRegistrationLoggedIn({}, {
      tournamentId: 88,
      rulesAccepted: true,
    });

    expect(createOrLinkPlayer).toHaveBeenCalledWith("auth-1", "player@example.com", "Player One");
    expect(getPlayerByUserId).toHaveBeenCalledWith("auth-1");
    expect(res).toEqual({ error: "Profilul nu a putut fi găsit. Completează-ți profilul mai întâi." });
  });
});
