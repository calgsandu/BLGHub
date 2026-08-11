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
      from: () => ({ where: () => Promise.resolve([{ id: 42 }]) }),
    });

    const { createOrLinkPlayer } = await import("./player");
    const id = await createOrLinkPlayer("uid-1", "test@x.com", "Test");
    expect(id).toBe(42);
  });
});
