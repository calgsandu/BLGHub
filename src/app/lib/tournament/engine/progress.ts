/**
 * Mersul unui bracket, fără bază de date: cine trece mai departe și ce meciuri se
 * câștigă fără joc. Serviciul încarcă meciurile, aplică funcțiile de aici și scrie
 * într-o singură tranzacție doar ce s-a schimbat.
 */
export type BracketSlot = { slot: number; entryId: number | null; score: number | null; isWinner: boolean };

export type BracketNode = {
  id: number;
  round: number;
  bracket: string;
  status: "pending" | "live" | "done";
  winnerEntryId: number | null;
  nextMatchId: number | null;
  nextSlot: number | null;
  loserNextMatchId: number | null;
  loserNextSlot: number | null;
  slots: BracketSlot[];
};

const NEXT_STARTED = "Meciul următor a început deja. Redeschide-l întâi pe acela.";

const occupied = (n: BracketNode) => n.slots.filter((s) => s.entryId !== null);

/** Jucat sau în joc. Un meci trecut automat, cu un singur participant, nu se pune la socoteală. */
export function isPlayed(n: BracketNode): boolean {
  return n.status === "live" || (n.status === "done" && occupied(n).length > 1);
}

/**
 * Pune (sau scoate, cu null) un participant pe locul la care duce un alt meci.
 * Dacă meciul de acolo se câștigase fără joc, se redeschide, cu tot ce trimisese
 * mai departe. Întoarce false dacă s-a jucat deja.
 */
function place(nodes: BracketNode[], matchId: number | null, slotNo: number | null, entryId: number | null): boolean {
  const n = nodes.find((x) => x.id === matchId);
  const slot = n?.slots.find((s) => s.slot === slotNo);
  if (!n || !slot || slot.entryId === entryId) return true;
  if (isPlayed(n)) return false;
  if (n.status === "done") {
    if (!place(nodes, n.nextMatchId, n.nextSlot, null)) return false;
    n.status = "pending";
    n.winnerEntryId = null;
  }
  slot.entryId = entryId;
  for (const s of n.slots) { s.score = null; s.isWinner = false; }
  return true;
}

/**
 * Închide meciurile în care un loc nu mai are de unde să se ocupe: singurul
 * participant trece mai departe, iar un meci gol eliberează și el locul următor.
 * La double elimination un „bye” nu are învins, deci în losers bracket rămân
 * locuri pe care nu le mai umple nimeni; fără pasul ăsta turneul se blochează.
 */
export function settleByes(nodes: BracketNode[]): void {
  const canStillFill = (matchId: number, slotNo: number) => nodes.some((n) => n.status !== "done" && (
    (n.nextMatchId === matchId && n.nextSlot === slotNo) ||
    (n.loserNextMatchId === matchId && n.loserNextSlot === slotNo)
  ));

  for (let changed = true; changed;) {
    changed = false;
    for (const n of nodes) {
      const empty = n.slots.filter((s) => s.entryId === null);
      if (n.status !== "pending" || empty.length === 0) continue;
      if (empty.some((s) => canStillFill(n.id, s.slot))) continue;

      const [only] = occupied(n);
      n.status = "done";
      n.winnerEntryId = only?.entryId ?? null;
      if (only) {
        only.isWinner = true;
        place(nodes, n.nextMatchId, n.nextSlot, only.entryId);
      }
      changed = true;
    }
  }
}

/** Închide un meci jucat și duce câștigătorul și învinsul mai departe. */
export function applyResult(nodes: BracketNode[], matchId: number, scores: { slot: number; score: number; isWinner: boolean }[]): void {
  const n = nodes.find((x) => x.id === matchId)!;
  for (const s of n.slots) {
    const result = scores.find((x) => x.slot === s.slot);
    s.score = result?.score ?? null;
    s.isWinner = result?.isWinner ?? false;
  }
  n.status = "done";
  n.winnerEntryId = n.slots.find((s) => s.isWinner)?.entryId ?? null;
  place(nodes, n.nextMatchId, n.nextSlot, n.winnerEntryId);
  place(nodes, n.loserNextMatchId, n.loserNextSlot, n.slots.find((s) => !s.isWinner)?.entryId ?? null);
  settleByes(nodes);
}

/** Anulează un rezultat trecut greșit. Scorul rămâne, ca să fie corectat; întoarce eroarea sau null. */
export function reopen(nodes: BracketNode[], matchId: number): string | null {
  const n = nodes.find((x) => x.id === matchId);
  if (!n || n.status !== "done" || !isPlayed(n)) return "Meciul nu are un rezultat de anulat.";
  if (!place(nodes, n.nextMatchId, n.nextSlot, null) || !place(nodes, n.loserNextMatchId, n.loserNextSlot, null)) {
    return NEXT_STARTED;
  }
  n.status = "pending";
  n.winnerEntryId = null;
  for (const s of n.slots) s.isWinner = false;
  return null;
}
