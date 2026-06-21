// Pure, DB-free tournament format engine contracts. One module per format_kind
// implements FormatEngine. The service layer wires engine output to Drizzle.

export type EngineEntry = { entryId: number; seed: number; label: string };

export type GeneratedParticipant = { slot: number; entryId: number | null };

export type BracketSide = "winners" | "losers" | "group" | "final";

export type GeneratedMatch = {
  /** temporary key used to wire next-match links before rows have DB ids */
  key: string;
  round: number;
  roundLabel: string;
  bracket: BracketSide;
  position: number;
  bestOf: number;
  participants: GeneratedParticipant[];
  nextMatchKey: string | null;
  nextSlot: number | null;
  loserNextMatchKey: string | null;
  loserNextSlot: number | null;
  sortOrder: number;
};

export type GeneratedStructure = { matches: GeneratedMatch[] };

export type ResultContext = {
  match: {
    round: number;
    bracket: string;
    position: number;
    nextMatchId: number | null;
    nextSlot: number | null;
    loserNextMatchId: number | null;
    loserNextSlot: number | null;
  };
  participants: { slot: number; entryId: number | null }[];
  scores: { slot: number; score: number }[];
};

export type ResultEffect = {
  winnerEntryId: number | null;
  loserEntryId: number | null;
  perParticipant: { slot: number; score: number; isWinner: boolean }[];
  advanceWinnerToMatchId: number | null;
  advanceWinnerToSlot: number | null;
  advanceLoserToMatchId: number | null;
  advanceLoserToSlot: number | null;
};

export interface FormatEngine {
  kind: string;
  shape: "tree" | "table";
  generate(entries: EngineEntry[], params: Record<string, unknown>): GeneratedStructure;
  onResult(ctx: ResultContext): ResultEffect;
}

export class EngineNotImplementedError extends Error {
  constructor(kind: string) {
    super(`Format engine "${kind}" nu este încă implementat.`);
    this.name = "EngineNotImplementedError";
  }
}
