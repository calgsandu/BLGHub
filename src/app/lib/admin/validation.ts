export type ActionState = { error?: string; ok?: boolean };

const DIACRITICS: Record<string, string> = {
  ă: "a", â: "a", î: "i", ș: "s", ş: "s", ț: "t", ţ: "t",
};

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[ăâîșşțţ]/g, (c) => DIACRITICS[c] ?? c)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/** Drizzle împachetează eroarea Postgres: codul stă pe `cause`, nu în mesaj. */
export function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return (err?.cause?.code ?? err?.code) === "23505";
}

export function parseRequired(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}
