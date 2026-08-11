import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/contact/ContactForm.tsx"), "utf8");

describe("ContactForm", () => {
  it("uses the server action with pending, honeypot, and validation states", () => {
    expect(source).toContain("useActionState");
    expect(source).toContain("submitContactAction");
    expect(source).toContain("useFormStatus");
    expect(source).toContain('name="website"');
    expect(source).toContain("tabIndex={-1}");
    expect(source).toContain('autoComplete="off"');
    expect(source).toContain('aria-live="polite"');
  });
});
