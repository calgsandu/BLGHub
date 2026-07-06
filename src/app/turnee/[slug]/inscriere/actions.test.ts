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
vi.mock("../../../lib/db/queries/enrollment", () => ({
  confirmSlot: vi.fn(),
  createEnrollment: vi.fn(),
  getEnrollmentByToken: vi.fn(),
  getEnrollmentForUser: vi.fn(),
  leaveSlot: vi.fn(),
  submitEnrollment: vi.fn(),
  withdrawEnrollment: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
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
describe("startEnrollment validation", () => {
  it("ensures the authenticated user has a linked player before enrollment", async () => {
    requireUser.mockResolvedValue({ id: "auth-1", email: "player@example.com", name: "Player One" });
    createOrLinkPlayer.mockResolvedValue(77);
    getPlayerByUserId.mockResolvedValue(null);

    const { startEnrollment } = await import("./actions");

    const res = await startEnrollment({}, {
      tournamentId: 88,
      rulesAccepted: true,
    });

    expect(createOrLinkPlayer).toHaveBeenCalledWith("auth-1", "player@example.com", "Player One");
    expect(getPlayerByUserId).toHaveBeenCalledWith("auth-1");
    expect(res).toEqual({ error: "Profilul nu a putut fi găsit." });
  });

  it("rejects when rulesAccepted is false", async () => {
    requireUser.mockResolvedValue({ id: "auth-1", email: "player@example.com", name: "Player One" });
    createOrLinkPlayer.mockResolvedValue(77);
    getPlayerByUserId.mockResolvedValue({ id: 77, faceitId: null, faceitSkillLevel: null });

    const { startEnrollment } = await import("./actions");

    const res = await startEnrollment({}, { tournamentId: 88, rulesAccepted: false });
    expect(res).toEqual({ error: "Trebuie să accepți regulamentul." });
  });
});
