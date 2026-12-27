export type RegState =
  | "draft" | "complete" | "pending" | "approved"
  | "rejected" | "waitlisted" | "checked_in" | "no_show";

/** Tranzițiile valide ale unei înscrieri. Stările terminale au lista goală. */
const TRANSITIONS: Record<RegState, RegState[]> = {
  draft: ["complete"],
  complete: ["draft", "pending"],
  pending: ["approved", "rejected", "waitlisted"],
  waitlisted: ["approved", "rejected"],
  approved: ["checked_in", "no_show", "rejected"],
  checked_in: ["rejected"], // a făcut check-in, dar pleacă înainte de start
  no_show: [],
  rejected: ["approved", "waitlisted"], // adminul se poate răzgândi
};

export function canTransition(from: RegState, to: RegState): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextAfterApproval(slotsAvailable: boolean): "approved" | "waitlisted" {
  return slotsAvailable ? "approved" : "waitlisted";
}

export function isRosterComplete(confirmed: number, min: number): boolean {
  return confirmed >= min;
}

/** Rolul unui slot nou: titular dacă mai e loc, altfel rezervă, altfel null (roster plin). */
export function pickSlotRole(
  titulari: number,
  subs: number,
  maxTitulari: number,
  maxSubs: number,
): "player" | "sub" | null {
  if (titulari < maxTitulari) return "player";
  if (subs < maxSubs) return "sub";
  return null;
}
