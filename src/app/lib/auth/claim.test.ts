import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db/index", () => ({ db: {} }));
vi.mock("../db/schema", () => ({
  players: "players", teams: "teams", teamMembers: "teamMembers",
  tournaments: "tournaments", tournamentEntries: "tournamentEntries",
  registrations: "registrations", registrationSlots: "registrationSlots",
  playerRankingPoints: "playerRankingPoints",
}));
vi.mock("drizzle-orm", () => {
  const op = (name: string) => (...args: unknown[]) => ({ op: name, args });
  return { eq: op("eq"), and: op("and"), or: op("or"), ne: op("ne"), isNull: op("isNull"), inArray: op("inArray"), sql: op("sql") };
});

import { db } from "../db/index";
import { claimLegacyPlayerByFaceit } from "./player";

type Step = { kind: "delete" | "update"; table: string };

/** Lanț drizzle fals: thenable, ca subinterogările nefolosite să nu execute nimic. */
function chain(rows: unknown[]) {
  const self: Record<string, unknown> = {};
  Object.assign(self, {
    from: () => self,
    where: () => self,
    limit: () => self,
    then: (res: (v: unknown) => unknown) => Promise.resolve(rows).then(res),
  });
  return self;
}

let batched: Step[] = [];

function setupDb(selects: unknown[][]) {
  batched = [];
  const d = db as unknown as Record<string, unknown>;
  const select = vi.fn();
  for (const rows of selects) select.mockReturnValueOnce(chain(rows));
  select.mockReturnValue(chain([]));
  d.select = select;
  d.delete = (table: string) => ({ where: () => ({ kind: "delete", table }) });
  d.update = (table: string) => ({ set: () => ({ where: () => ({ kind: "update", table }) }) });
  d.batch = vi.fn((steps: Step[]) => { batched = steps; return Promise.resolve([]); });
}

const me = { id: 90, userId: "uid-9", email: "shizu@mail.com", phone: null, discord: null, avatarConfig: null };

beforeEach(() => vi.clearAllMocks());

describe("claimLegacyPlayerByFaceit", () => {
  it("fără profil istoric potrivit, păstrează id-ul curent și nu atinge nimic", async () => {
    setupDb([[]]);
    const id = await claimLegacyPlayerByFaceit(90, "guid-1", "5h1zzu");
    expect(id).toBe(90);
    expect((db as unknown as { batch: unknown }).batch).not.toHaveBeenCalled();
  });

  it("la potrivire, rândul legacy supraviețuiește", async () => {
    setupDb([[{ id: 74 }], [me]]);
    const id = await claimLegacyPlayerByFaceit(90, "guid-1", "5h1zzu");
    expect(id).toBe(74);
  });

  it("șterge rândul nou ÎNAINTE de a-i muta user_id/email pe cel legacy", async () => {
    // user_id și email sunt UNIQUE: ordinea inversă ar arunca constraint violation.
    setupDb([[{ id: 74 }], [me]]);
    await claimLegacyPlayerByFaceit(90, "guid-1", "5h1zzu");

    const del = batched.findIndex((s) => s.kind === "delete" && s.table === "players");
    const upd = batched.findIndex((s) => s.kind === "update" && s.table === "players");
    expect(del).toBeGreaterThanOrEqual(0);
    expect(upd).toBeGreaterThan(del);
  });

  it("mută fiecare referință spre jucător înainte de ștergere, ca să nu cascadeze date", async () => {
    setupDb([[{ id: 74 }], [me]]);
    await claimLegacyPlayerByFaceit(90, "guid-1", "5h1zzu");

    const del = batched.findIndex((s) => s.kind === "delete" && s.table === "players");
    const moved = batched.slice(0, del).filter((s) => s.kind === "update").map((s) => s.table);
    expect(moved).toEqual([
      "teamMembers", "tournamentEntries", "teams", "tournaments",
      "registrations", "registrationSlots", "playerRankingPoints",
    ]);
  });
});
