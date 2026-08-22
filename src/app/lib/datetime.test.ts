import { describe, expect, it } from "vitest";
import { parseLocalInput, roFormat, toLocalInput } from "./datetime";

// 2026-05-30T17:00:00Z = 20:00 la Chișinău (UTC+3, ora de vară).
const d = new Date("2026-05-30T17:00:00Z");

describe("roFormat", () => {
  it("formatează în ora Moldovei, nu în fusul procesului", () => {
    expect(roFormat(d, { hour: "2-digit", minute: "2-digit" })).toBe("20:00");
  });
  it("nu se mută pe ziua precedentă la ore mici", () => {
    const nightUtc = new Date("2026-05-30T22:30:00Z"); // 01:30 pe 31 la Chișinău
    expect(roFormat(nightUtc, { day: "2-digit", month: "2-digit" })).toBe("31.05");
  });
  it("respectă opțiunile primite", () => {
    expect(roFormat(d, { day: "2-digit", month: "long", year: "numeric" })).toBe("30 mai 2026");
  });
});

describe("parseLocalInput / toLocalInput", () => {
  it("citește inputul ca oră de Chișinău, nu ca oră a serverului", () => {
    // 30 mai = ora de vară (UTC+3): 20:00 local = 17:00Z
    expect(parseLocalInput("2026-05-30T20:00")?.toISOString()).toBe("2026-05-30T17:00:00.000Z");
  });
  it("ține cont de ora de iarnă (UTC+2)", () => {
    expect(parseLocalInput("2026-01-15T20:00")?.toISOString()).toBe("2026-01-15T18:00:00.000Z");
  });
  it("face drumul dus-întors", () => {
    const iso = "2026-05-30T20:00";
    expect(toLocalInput(parseLocalInput(iso)!)).toBe(iso);
    const winter = "2026-01-15T09:30";
    expect(toLocalInput(parseLocalInput(winter)!)).toBe(winter);
  });
  it("respinge inputul gol sau stricat", () => {
    expect(parseLocalInput("")).toBeNull();
    expect(parseLocalInput("mâine")).toBeNull();
  });
});
