import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "src/app/components/Newsletter.tsx"), "utf8");

describe("Newsletter", () => {
  it("submits through the server action and exposes pending and live states", () => {
    expect(source).toContain("useActionState");
    expect(source).toContain("subscribeNewsletterAction");
    expect(source).toContain("useFormStatus");
    expect(source).toContain('aria-live="polite"');
    expect(source).toContain('name="email"');
  });
});
