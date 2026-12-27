import { asc, eq, sql } from "drizzle-orm";
import { db, writeAll } from "../db/index";
import {
  matches, matchParticipants, tournaments, tournamentEntries, tournamentFormats,
  players, teams,
} from "../db/schema";
import { getEngine, type EngineEntry } from "./engine";
import { applyResult, isPlayed, reopen, settleByes, type BracketNode } from "./engine/progress";
import { getMatchesForTournament } from "../db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "./engine/standings";
import {
  computeRandomSlotAssignments, validateSlotAssignments,
  type BracketSlotAssignment, type BracketSlotRef,
} from "./workspace";

export type ServiceResult = { ok: true } | { ok: false; error: string };

type Write = Parameters<typeof writeAll>[0][number];

const isTree = (bracket: string) => bracket !== "group";

async function loadBracket(tournamentId: number): Promise<BracketNode[]> {
  const rows = await db
    .select({ match: matches, part: matchParticipants })
    .from(matches)
    .leftJoin(matchParticipants, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId))
    .orderBy(asc(matches.sortOrder), asc(matches.id), asc(matchParticipants.slot));

  const byId = new Map<number, BracketNode>();
  for (const { match, part } of rows) {
    const node = byId.get(match.id) ?? { ...match, slots: [] };
    byId.set(match.id, node);
    if (part) node.slots.push({ slot: part.slot, entryId: part.entryId, score: part.score, isWinner: part.isWinner });
  }
  // Ștergerea unui participant îi ia și rândul din meci: locul lui rămâne, gol.
  for (const node of byId.values()) {
    if (!isTree(node.bracket)) continue;
    for (const slot of [1, 2]) {
      if (!node.slots.some((s) => s.slot === slot)) node.slots.push({ slot, entryId: null, score: null, isWinner: false });
    }
    node.slots.sort((a, b) => a.slot - b.slot);
  }
  return [...byId.values()];
}

/** Scrie diferența dintre două stări ale aceluiași bracket. */
async function saveBracket(before: BracketNode[], after: BracketNode[], extra: Write[] = []): Promise<void> {
  const writes: Write[] = [];
  after.forEach((node, i) => {
    const old = before[i];
    if (old.status !== node.status || old.winnerEntryId !== node.winnerEntryId) {
      writes.push(db.update(matches).set({ status: node.status, winnerEntryId: node.winnerEntryId }).where(eq(matches.id, node.id)));
    }
    node.slots.forEach((slot, j) => {
      const was = old.slots[j];
      if (was.entryId === slot.entryId && was.score === slot.score && was.isWinner === slot.isWinner) return;
      const value = { entryId: slot.entryId, score: slot.score, isWinner: slot.isWinner, placement: null, points: null };
      writes.push(db.insert(matchParticipants).values({ matchId: node.id, slot: slot.slot, ...value })
        .onConflictDoUpdate({ target: [matchParticipants.matchId, matchParticipants.slot], set: value }));
    });
  });
  await writeAll([...writes, ...extra]);
}

/** S-a jucat ceva la turneu? De aici încolo participanții și structura nu se mai ating. */
export async function hasPlayedMatches(tournamentId: number): Promise<boolean> {
  return (await loadBracket(tournamentId)).some(isPlayed);
}

/** Generate (or regenerate) the bracket for a tournament from its seeded entries. */
export async function generateBracket(tournamentId: number): Promise<ServiceResult> {
  return generateBracketInternal(tournamentId, { emptyFirstRound: false });
}

/** Generate the bracket structure but leave first-round tree slots empty for manual placement. */
export async function generateEmptyBracket(tournamentId: number): Promise<ServiceResult> {
  return generateBracketInternal(tournamentId, { emptyFirstRound: true });
}

async function generateBracketInternal(
  tournamentId: number,
  options: { emptyFirstRound: boolean },
): Promise<ServiceResult> {
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, tournamentId));
  if (!t) return { ok: false, error: "Turneu inexistent." };
  if (!t.formatId) return { ok: false, error: "Turneul nu are un format setat." };
  const [fmt] = await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId));
  if (!fmt) return { ok: false, error: "Format inexistent." };

  // load seeded entries with display names, ordered by seed (nulls last) then id
  const entryRows = await db
    .select({
      id: tournamentEntries.id, seed: tournamentEntries.seed,
      playerName: players.name, teamName: teams.name,
    })
    .from(tournamentEntries)
    .leftJoin(players, eq(tournamentEntries.playerId, players.id))
    .leftJoin(teams, eq(tournamentEntries.teamId, teams.id))
    .where(eq(tournamentEntries.tournamentId, tournamentId));

  if (entryRows.length < 2) return { ok: false, error: "Sunt necesari cel puțin 2 participanți înscriși." };

  const ordered = [...entryRows].sort((a, b) => {
    const sa = a.seed ?? Number.MAX_SAFE_INTEGER;
    const sb = b.seed ?? Number.MAX_SAFE_INTEGER;
    return sa !== sb ? sa - sb : a.id - b.id;
  });
  const engineEntries: EngineEntry[] = ordered.map((e, i) => (
    { entryId: e.id, seed: i + 1, label: e.playerName ?? e.teamName ?? "—" }
  ));

  let engine;
  try {
    engine = getEngine(fmt.kind);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Format neimplementat." };
  }
  if (options.emptyFirstRound && engine.shape !== "tree") {
    return { ok: false, error: "Așezarea manuală în sloturi este disponibilă pentru bracket-uri tree." };
  }

  const { matches: gen } = engine.generate(engineEntries, (fmt.params ?? {}) as Record<string, unknown>);

  // Id-urile se rezervă înainte, ca legăturile dintre meciuri să intre din prima, iar
  // bracket-ul să se scrie dintr-o bucată: ori e cel nou întreg, ori rămâne cel vechi.
  const { rows: ids } = await db.execute<{ id: number }>(
    sql`select nextval(pg_get_serial_sequence('matches', 'id'))::int as id from generate_series(1, ${gen.length})`,
  );
  const idOf = new Map(gen.map((gm, i) => [gm.key, ids[i].id]));
  const link = (key: string | null) => (key ? idOf.get(key) ?? null : null);
  const nodes: BracketNode[] = gen.map((gm) => ({
    id: idOf.get(gm.key)!, round: gm.round, bracket: gm.bracket, status: "pending", winnerEntryId: null,
    nextMatchId: link(gm.nextMatchKey), nextSlot: gm.nextSlot,
    loserNextMatchId: link(gm.loserNextMatchKey), loserNextSlot: gm.loserNextSlot,
    slots: gm.participants.map((p) => ({
      slot: p.slot, score: null, isWinner: false,
      entryId: options.emptyFirstRound && isEditableTreeSlot(gm.round, gm.bracket) ? null : p.entryId,
    })),
  }));
  if (engine.shape === "tree" && !options.emptyFirstRound) settleByes(nodes);

  await writeAll([
    db.delete(matches).where(eq(matches.tournamentId, tournamentId)), // participanții cad în cascadă
    db.insert(matches).values(gen.map((gm, i) => {
      const { id, status, winnerEntryId, nextMatchId, nextSlot, loserNextMatchId, loserNextSlot } = nodes[i];
      return {
        id, tournamentId, status, winnerEntryId, nextMatchId, nextSlot, loserNextMatchId, loserNextSlot,
        round: gm.round, roundLabel: gm.roundLabel, bracket: gm.bracket,
        position: gm.position, bestOf: gm.bestOf, sortOrder: gm.sortOrder,
      };
    })),
    db.insert(matchParticipants).values(nodes.flatMap((n) => n.slots.map((slot) => ({ matchId: n.id, ...slot })))),
  ]);
  return { ok: true };
}

function isEditableTreeSlot(round: number, bracket: string): boolean {
  return round === 1 && (bracket === "winners" || bracket === "final");
}

type Placement = { before: BracketNode[]; slots: BracketSlotRef[]; assignments: BracketSlotAssignment[]; entryIds: number[] };

/** Bracket-ul pregătit pentru așezare: încă fără rezultate, cu sloturile din runda 1. */
async function loadPlacement(tournamentId: number): Promise<{ ok: true; data: Placement } | { ok: false; error: string }> {
  const [before, entries] = await Promise.all([
    loadBracket(tournamentId),
    db.select({ id: tournamentEntries.id }).from(tournamentEntries).where(eq(tournamentEntries.tournamentId, tournamentId)),
  ]);
  if (before.some((n) => n.status !== "pending" || n.slots.some((s) => s.score !== null || s.isWinner))) {
    return { ok: false, error: "Bracket-ul are deja rezultate/live. Regenerează înainte de modificări." };
  }
  const assignments = before
    .filter((n) => isEditableTreeSlot(n.round, n.bracket))
    .flatMap((n) => n.slots.map((s) => ({ matchId: n.id, slot: s.slot, entryId: s.entryId })));
  if (assignments.length === 0) return { ok: false, error: "Generează mai întâi bracket-ul gol." };
  return {
    ok: true,
    data: { before, assignments, entryIds: entries.map((e) => e.id), slots: assignments.map(({ matchId, slot }) => ({ matchId, slot })) },
  };
}

async function savePlacement(
  { before, slots, entryIds }: Placement, assignments: BracketSlotAssignment[], settle: boolean,
): Promise<ServiceResult> {
  const validation = validateSlotAssignments(slots, assignments, entryIds);
  if (!validation.ok) return validation;
  const after = structuredClone(before);
  for (const a of assignments) {
    after.find((n) => n.id === a.matchId)!.slots.find((s) => s.slot === a.slot)!.entryId = a.entryId;
  }
  if (settle) settleByes(after);
  await saveBracket(before, after);
  return { ok: true };
}

/**
 * Drag & drop: move an entry into a round-1 slot (or out of the bracket when target is null).
 * Clears the entry's previous slot; a previous occupant of the target slot goes back to the pool.
 */
export async function moveEntryToSlot(
  tournamentId: number,
  entryId: number,
  target: { matchId: number; slot: number } | null,
): Promise<ServiceResult> {
  const placement = await loadPlacement(tournamentId);
  if (!placement.ok) return placement;
  const { assignments, entryIds } = placement.data;
  if (!entryIds.includes(entryId)) return { ok: false, error: "Participant neînscris în turneu." };
  const isTarget = (a: BracketSlotRef) => a.matchId === target?.matchId && a.slot === target.slot;
  if (target && !assignments.some(isTarget)) return { ok: false, error: "Slotul nu poate fi modificat." };
  return savePlacement(placement.data, assignments.map((a) => ({
    ...a, entryId: isTarget(a) ? entryId : a.entryId === entryId ? null : a.entryId,
  })), false);
}

export async function randomizeBracketSlots(tournamentId: number): Promise<ServiceResult> {
  const placement = await loadPlacement(tournamentId);
  if (!placement.ok) return placement;
  const { slots, entryIds } = placement.data;
  if (entryIds.length < 2) return { ok: false, error: "Sunt necesari cel puțin 2 participanți înscriși." };
  if (entryIds.length > slots.length) return { ok: false, error: "Sunt mai mulți participanți decât sloturi. Regenerează bracket-ul." };
  return savePlacement(placement.data, computeRandomSlotAssignments(entryIds, slots), true);
}

export async function finalizeBracketSlots(tournamentId: number): Promise<ServiceResult> {
  const placement = await loadPlacement(tournamentId);
  if (!placement.ok) return placement;
  const { assignments, entryIds } = placement.data;
  if (new Set(assignments.flatMap((a) => a.entryId ?? [])).size !== entryIds.length) {
    return { ok: false, error: "Așază toți participanții în sloturi înainte de aplicare." };
  }
  return savePlacement(placement.data, assignments, true);
}

async function getMatchWithFormat(matchId: number) {
  const [row] = await db
    .select({ tournamentId: matches.tournamentId, bracket: matches.bracket, kind: tournamentFormats.kind })
    .from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .leftJoin(tournamentFormats, eq(tournamentFormats.id, tournaments.formatId))
    .where(eq(matches.id, matchId));
  return row;
}

/** Record a head-to-head result, advance the winner, set champion on the final. */
export async function recordMatchResult(
  matchId: number, scoreA: number, scoreB: number,
): Promise<ServiceResult> {
  const m = await getMatchWithFormat(matchId);
  const before = m ? await loadBracket(m.tournamentId) : [];
  const node = before.find((n) => n.id === matchId);
  if (!m || !node) return { ok: false, error: "Meci inexistent." };

  const p1 = node.slots.find((s) => s.slot === 1);
  const p2 = node.slots.find((s) => s.slot === 2);
  if (!p1?.entryId || !p2?.entryId) return { ok: false, error: "Ambii participanți trebuie stabiliți înainte de scor." };
  if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0)
    return { ok: false, error: "Scorurile trebuie să fie numere întregi pozitive." };
  if (scoreA === scoreB) return { ok: false, error: "Scor egal, nu există câștigător." };
  if (node.status === "done") {
    // Dublu click pe „Finalizează”: a doua cerere nu are ce schimba.
    if (p1.score === scoreA && p2.score === scoreB) return { ok: true };
    return { ok: false, error: "Meciul e deja finalizat. Redeschide-l ca să schimbi rezultatul." };
  }

  const kind = m.kind ?? "single_elim";
  const effect = getEngine(kind).onResult({
    match: { ...node, position: 0 },
    participants: [{ slot: 1, entryId: p1.entryId }, { slot: 2, entryId: p2.entryId }],
    scores: [{ slot: 1, score: scoreA }, { slot: 2, score: scoreB }],
  });
  const after = structuredClone(before);
  applyResult(after, matchId, effect.perParticipant);
  const isFinal = node.bracket === "final" && node.nextMatchId === null;
  await saveBracket(before, after, isFinal ? [setChampion(m.tournamentId, effect.winnerEntryId)] : []);

  await maybeSetStandingsChampion(m.tournamentId, kind);
  return { ok: true };
}

/** Anulează un rezultat trecut greșit, cât timp meciurile următoare nu au început. */
export async function reopenMatch(matchId: number): Promise<ServiceResult> {
  const m = await getMatchWithFormat(matchId);
  const before = m ? await loadBracket(m.tournamentId) : [];
  if (!m) return { ok: false, error: "Meci inexistent." };
  const after = structuredClone(before);
  const error = reopen(after, matchId);
  if (error) return { ok: false, error };
  // Campionul vine din finală sau, la grupe, din clasamentul întreg.
  const decidedChampion = m.bracket === "final" || m.bracket === "group";
  await saveBracket(before, after, decidedChampion ? [setChampion(m.tournamentId, null)] : []);
  return { ok: true };
}

/** For table formats (no final match), set champion = rank-1 entry once every match is done. */
async function maybeSetStandingsChampion(tournamentId: number, kind: string): Promise<void> {
  if (kind !== "round_robin" && kind !== "br_points") return;
  const all = await getMatchesForTournament(tournamentId);
  if (all.length === 0 || all.some((mm) => mm.status !== "done")) return;
  const sm: StandingsMatch[] = all.map((mm) => ({
    status: mm.status, bracket: mm.bracket,
    participants: mm.participants.map((p) => ({
      entryId: p.entryId, name: p.name ?? "—", score: p.score,
      placement: p.placement, points: p.points, isWinner: p.isWinner,
    })),
  }));
  const table = kind === "round_robin" ? roundRobinStandings(sm) : brPointsStandings(sm);
  const champ = table.find((r) => r.rank === 1);
  if (champ?.entryId != null) await setChampion(tournamentId, champ.entryId);
}

/** Record an N-player lobby result by placement (br_points). */
export async function recordLobbyResult(
  matchId: number, placements: { slot: number; placement: number }[],
): Promise<ServiceResult> {
  const [m] = await db.select().from(matches).where(eq(matches.id, matchId));
  if (!m) return { ok: false, error: "Meci inexistent." };
  const parts = await db.select().from(matchParticipants).where(eq(matchParticipants.matchId, matchId));
  const bySlot = new Map(parts.map((p) => [p.slot, p]));
  const placeBySlot = new Map(placements.map((p) => [p.slot, p.placement]));
  for (const p of parts) {
    const pl = placeBySlot.get(p.slot);
    if (pl == null || !Number.isInteger(pl) || pl < 1) return { ok: false, error: "Fiecare participant are nevoie de un plasament valid." };
  }
  const seen = new Set<number>();
  for (const pl of placeBySlot.values()) {
    if (seen.has(pl)) return { ok: false, error: "Plasamente duplicate în lobby." };
    seen.add(pl);
  }

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, m.tournamentId));
  const [fmt] = t?.formatId ? await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId)) : [undefined];
  const kind = fmt?.kind ?? "br_points";
  const engine = getEngine(kind);
  const effect = engine.onResult({
    match: { round: m.round, bracket: m.bracket, position: m.position, nextMatchId: null, nextSlot: null, loserNextMatchId: null, loserNextSlot: null },
    participants: parts.map((p) => ({ slot: p.slot, entryId: p.entryId })),
    scores: parts.map((p) => ({ slot: p.slot, score: placeBySlot.get(p.slot)! })),
  });
  await writeAll([
    ...effect.perParticipant.map((pp) => db.update(matchParticipants)
      .set({ points: pp.score, placement: placeBySlot.get(pp.slot)!, isWinner: pp.isWinner })
      .where(eq(matchParticipants.id, bySlot.get(pp.slot)!.id))),
    db.update(matches).set({ status: "done", winnerEntryId: effect.winnerEntryId }).where(eq(matches.id, matchId)),
  ]);
  await maybeSetStandingsChampion(m.tournamentId, kind);
  return { ok: true };
}

function setChampion(tournamentId: number, entryId: number | null) {
  const from = (column: "player_id" | "team_id") => sql`(select ${sql.identifier(column)} from ${tournamentEntries} where ${tournamentEntries.id} = ${entryId})`;
  return db.update(tournaments).set({ winnerPlayerId: from("player_id"), winnerTeamId: from("team_id") })
    .where(eq(tournaments.id, tournamentId));
}
