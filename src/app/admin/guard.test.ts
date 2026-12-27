import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = readdirSync("src/app/admin", { recursive: true, encoding: "utf8" });
const read = (file: string) => readFileSync(`src/app/admin/${file}`, "utf8");

describe("admin authorization", () => {
  // The gate in admin/layout.tsx is skippable: a client can request the page segment
  // alone, with a router state claiming the layout is already rendered.
  it.each(files.filter((f) => /(^|\/)(page|layout)\.tsx$/.test(f)))("%s checks admin rights itself", (file) => {
    expect(read(file)).toContain("await requireAdmin()");
  });

  // Server actions are public POST endpoints, reachable without rendering any page.
  it.each(files.filter((f) => /(^|\/)actions\.ts$/.test(f)))("%s guards every action", (file) => {
    const source = read(file);
    expect(source.match(/await requireAdmin\(\)/g)?.length).toBe(source.match(/^export async function/gm)?.length);
  });
});
