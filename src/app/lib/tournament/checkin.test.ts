import { describe, expect, it } from "vitest";
import { checkinWindow, isCheckinOpen } from "./checkin";

const T = (over: Partial<{
  startsAt: Date | null;
  checkinOpensAt: Date | null;
  checkinClosesAt: Date | null;
}> = {}) => ({
  startsAt: new Date("2026-07-10T18:00:00Z"),
  checkinOpensAt: null,
  checkinClosesAt: null,
  ...over,
});

describe("checkinWindow", () => {
  it("folosește ferestrele explicite când există", () => {
    const opens = new Date("2026-07-10T16:00:00Z");
    const closes = new Date("2026-07-10T17:30:00Z");
    expect(checkinWindow(T({ checkinOpensAt: opens, checkinClosesAt: closes }))).toEqual({
      opensAt: opens,
      closesAt: closes,
    });
  });
  it("derivă start−60min → start−15min din startsAt", () => {
    const w = checkinWindow(T());
    expect(w?.opensAt.toISOString()).toBe("2026-07-10T17:00:00.000Z");
    expect(w?.closesAt.toISOString()).toBe("2026-07-10T17:45:00.000Z");
  });
  it("null fără startsAt și fără ferestre explicite", () => {
    expect(checkinWindow(T({ startsAt: null }))).toBeNull();
  });
});

describe("isCheckinOpen", () => {
  it("deschis doar în fereastră", () => {
    const t = T();
    expect(isCheckinOpen(t, new Date("2026-07-10T16:59:00Z"))).toBe(false);
    expect(isCheckinOpen(t, new Date("2026-07-10T17:10:00Z"))).toBe(true);
    expect(isCheckinOpen(t, new Date("2026-07-10T17:46:00Z"))).toBe(false);
  });
  it("închis fără fereastră", () => {
    expect(isCheckinOpen(T({ startsAt: null }), new Date())).toBe(false);
  });
});
