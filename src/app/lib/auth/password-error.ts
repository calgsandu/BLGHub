/** What to tell someone whose password change failed. The Neon client throws these, it does not return them. */
export function passwordErrorText(error: unknown): string {
  const { code, status, message } = (error ?? {}) as { code?: string; status?: number; message?: string };
  if (code === "identity_not_found") return "Contul tău intră cu Google și nu are parolă pe BLG Hub. Nu ai ce schimba aici.";
  if (code === "invalid_credentials") return "Parola curentă nu e corectă.";
  if (status === 429 && message) return message;
  return "Parola nu a putut fi schimbată. Încearcă din nou.";
}
