import { EngineNotImplementedError, type FormatEngine } from "./types";
import { singleElim } from "./single-elim";
import { doubleElim } from "./double-elim";
import { roundRobin } from "./round-robin";

const ENGINES: Record<string, FormatEngine> = {
  single_elim: singleElim,
  double_elim: doubleElim,
  round_robin: roundRobin,
  // groups_ko, swiss, br_points — Sub-project B
};

export function getEngine(kind: string): FormatEngine {
  const engine = ENGINES[kind];
  if (!engine) throw new EngineNotImplementedError(kind);
  return engine;
}

export function isEngineImplemented(kind: string): boolean {
  return kind in ENGINES;
}

export function getEngineShape(kind: string): "tree" | "table" {
  try {
    return getEngine(kind).shape;
  } catch {
    return "tree";
  }
}

export * from "./types";
