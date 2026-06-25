import { EngineNotImplementedError, type FormatEngine } from "./types";
import { singleElim } from "./single-elim";
import { doubleElim } from "./double-elim";
import { roundRobin } from "./round-robin";
import { brPoints } from "./br-points";

const ENGINES: Record<string, FormatEngine> = {
  single_elim: singleElim,
  double_elim: doubleElim,
  round_robin: roundRobin,
  br_points: brPoints,
  // groups_ko, swiss — Sub-project B2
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
