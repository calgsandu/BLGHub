import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUser, createOrLinkPlayer, getPlayerByUserId, getEnrollmentForUser,
  submitEnrollment, checkInRegistration, withdrawEnrollment, queueRegistrationEvent,
  loadRegistrationEmailContext, queueRegistrationEventFromContext,
} = vi.hoisted(() => ({
  requireUser: vi.fn(),
  createOrLinkPlayer: vi.fn(),
  getPlayerByUserId: vi.fn(),
  getEnrollmentForUser: vi.fn(),
  submitEnrollment: vi.fn(),
  checkInRegistration: vi.fn(),
  withdrawEnrollment: vi.fn(),
  queueRegistrationEvent: vi.fn(),
  loadRegistrationEmailContext: vi.fn(),
  queueRegistrationEventFromContext: vi.fn(),
}));

vi.mock("../../../lib/auth/session", () => ({ requireUser }));
vi.mock("../../../lib/auth/player", () => ({ createOrLinkPlayer }));
vi.mock("../../../lib/db/queries/account", () => ({
  getPlayerByUserId,
  getMyTeams: vi.fn(),
}));
vi.mock("../../../lib/db/queries/enrollment", () => ({
  checkInRegistration,
  confirmSlot: vi.fn(),
  createEnrollment: vi.fn(),
  duplicateParticipantError: vi.fn(),
  getEnrollmentByToken: vi.fn(),
  getEnrollmentForUser,
  leaveSlot: vi.fn(),
  submitEnrollment,
  withdrawEnrollment,
}));
vi.mock("../../../lib/email/events", () => ({
  queueRegistrationEvent,
  loadRegistrationEmailContext,
  queueRegistrationEventFromContext,
}));
vi.mock("../../../lib/tournament/checkin", () => ({ isCheckinOpen: vi.fn(() => true) }));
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

describe("enrollment email events", () => {
  const view = {
    registration: { id: 31, state: "pending" },
    tournament: { slug: "blg-cup" },
    slots: [],
  };

  beforeEach(() => {
    requireUser.mockResolvedValue({ id: "auth-1", email: "player@example.com", name: "Player One" });
    createOrLinkPlayer.mockResolvedValue(77);
    getPlayerByUserId.mockResolvedValue({ id: 77 });
    getEnrollmentForUser.mockResolvedValue(view);
    submitEnrollment.mockResolvedValue(null);
    checkInRegistration.mockResolvedValue(null);
    queueRegistrationEvent.mockResolvedValue(undefined);
    queueRegistrationEventFromContext.mockResolvedValue(undefined);
  });

  it("queues submission only after submit succeeds", async () => {
    const { submitMyEnrollment } = await import("./actions");

    expect(await submitMyEnrollment({}, { tournamentId: 8 })).toEqual({ ok: true });
    expect(queueRegistrationEvent).toHaveBeenCalledWith("registration-submitted", 31);
  });

  it("queues check-in confirmation after the state transition", async () => {
    const { checkInMyEnrollment } = await import("./actions");

    expect(await checkInMyEnrollment({}, { tournamentId: 8 })).toEqual({ ok: true });
    expect(queueRegistrationEvent).toHaveBeenCalledWith("checkin-confirmed", 31);
  });

  it("captures withdrawal context before deleting the registration", async () => {
    const context = { registrationId: 31, recipient: "player@example.com" };
    loadRegistrationEmailContext.mockResolvedValue(context);
    const { withdrawMyEnrollment } = await import("./actions");

    expect(await withdrawMyEnrollment({}, { tournamentId: 8 })).toEqual({ ok: true });
    expect(loadRegistrationEmailContext).toHaveBeenCalledWith(31);
    expect(withdrawEnrollment).toHaveBeenCalledWith(31);
    expect(queueRegistrationEventFromContext).toHaveBeenCalledWith("registration-withdrawn", context);
    expect(loadRegistrationEmailContext.mock.invocationCallOrder[0]).toBeLessThan(
      withdrawEnrollment.mock.invocationCallOrder[0],
    );
  });
});
