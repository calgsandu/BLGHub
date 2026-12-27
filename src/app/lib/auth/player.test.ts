import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db/index", () => ({ db: {} }));
vi.mock("../db/schema", () => ({
  players: "players_table",
}));

const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockInsert = vi.fn();

vi.mock("drizzle-orm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("drizzle-orm")>();
  return { ...actual, eq: actual.eq };
});

import { db } from "../db/index";

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
});

describe("createOrLinkPlayer path selection", () => {
  it("returns existing player id when userId already linked", async () => {
    (db as unknown as Record<string, unknown>).select = mockSelect;
    mockSelect.mockReturnValue({
      from: () => ({ where: () => Promise.resolve([{ id: 42, slug: "test" }]) }),
    });

    const { createOrLinkPlayer } = await import("./player");
    const id = await createOrLinkPlayer({ id: "uid-1", email: "test@x.com", name: "Test" });
    expect(id).toBe(42);
  });
});

describe("createOrLinkPlayer public address", () => {
  beforeEach(() => Object.assign(db, { select: mockSelect, update: mockUpdate, insert: mockInsert }));
  const rows = (...results: unknown[][]) => results.forEach((r) => (
    mockSelect.mockReturnValueOnce({ from: () => ({ where: () => Promise.resolve(r) }) })
  ));

  it("gives a new account a free address, or it never shows up on /jucatori", async () => {
    rows([], [{ slug: "ion-rusu" }]);
    const values = vi.fn(() => ({ onConflictDoNothing: () => ({ returning: () => Promise.resolve([{ id: 9 }]) }) }));
    mockInsert.mockReturnValue({ values });
    const { createOrLinkPlayer } = await import("./player");
    expect(await createOrLinkPlayer({ id: "uid-9", email: "ion@x.com", name: "Ion Rusu" })).toBe(9);
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ slug: "ion-rusu-2" }));
  });

  it("repairs an account created before addresses were assigned", async () => {
    rows([{ id: 42, slug: null, name: "Țurcanu", gamertag: null }], []);
    const set = vi.fn(() => ({ where: () => Promise.resolve() }));
    mockUpdate.mockReturnValue({ set });
    const { createOrLinkPlayer } = await import("./player");
    expect(await createOrLinkPlayer({ id: "uid-1", email: "t@x.com", name: "T" })).toBe(42);
    expect(set).toHaveBeenCalledWith({ slug: "turcanu" });
  });
});

describe("createOrLinkPlayer email ownership", () => {
  beforeEach(() => {
    Object.assign(db, { select: mockSelect, update: mockUpdate, insert: mockInsert });
    mockSelect.mockReturnValue({ from: () => ({ where: () => Promise.resolve([]) }) });
  });

  it("never links an existing row to an unverified address", async () => {
    // The email is taken, so the insert hits the unique index and returns nothing.
    mockInsert.mockReturnValue({
      values: () => ({ onConflictDoNothing: () => ({ returning: () => Promise.resolve([]) }) }),
    });
    const { createOrLinkPlayer } = await import("./player");
    expect(await createOrLinkPlayer({ id: "uid-2", email: "victim@x.com", name: "Mallory" })).toBeNull();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("links the historical row once the address is verified", async () => {
    mockUpdate.mockReturnValue({
      set: () => ({ where: () => ({ returning: () => Promise.resolve([{ id: 7 }]) }) }),
    });
    const { createOrLinkPlayer } = await import("./player");
    expect(await createOrLinkPlayer({ id: "uid-3", email: "owner@x.com", emailVerified: true })).toBe(7);
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
