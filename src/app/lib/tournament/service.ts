import { eq, and } from "drizzle-orm";
import { db } from "../db/index";
import {
  matches, matchParticipants, tournaments, tournamentEntries, tournamentFormats,
  players, teams,
} from "../db/schema";
import { getEngine, type EngineEntry } from "./engine";
import { getMatchesForTournament } from "../db/queries/matches";
import { roundRobinStandings, brPointsStandings, type StandingsMatch } from "./engine/standings";
import { computeRandomSlotAssignments, validateSlotAssignments, type BracketSlotRef } from "./workspace";

export type ServiceResult = { ok: true } | { ok: false; error: string };

async function entryLabel(e: { playerName: string | null; teamName: string | null }): Promise<string> {
  return e.playerName ?? e.teamName ?? "—";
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
  const engineEntries: EngineEntry[] = await Promise.all(
    ordered.map(async (e, i) => ({ entryId: e.id, seed: i + 1, label: await entryLabel(e) })),
  );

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

  // wipe existing (cascade clears participants), then insert fresh
  await db.delete(matches).where(eq(matches.tournamentId, tournamentId));

  // pass 1: insert match rows, capture key -> db id
  const keyToId = new Map<string, number>();
  for (const gm of gen) {
    const [row] = await db.insert(matches).values({
      tournamentId, round: gm.round, roundLabel: gm.roundLabel, bracket: gm.bracket,
      position: gm.position, bestOf: gm.bestOf, sortOrder: gm.sortOrder,
    }).returning({ id: matches.id });
    keyToId.set(gm.key, row.id);
  }

  // pass 2: resolve next-match links + insert participants
  for (const gm of gen) {
    const id = keyToId.get(gm.key)!;
    await db.update(matches).set({
      nextMatchId: gm.nextMatchKey ? keyToId.get(gm.nextMatchKey) ?? null : null,
      nextSlot: gm.nextSlot,
      loserNextMatchId: gm.loserNextMatchKey ? keyToId.get(gm.loserNextMatchKey) ?? null : null,
      loserNextSlot: gm.loserNextSlot,
    }).where(eq(matches.id, id));
    for (const p of gm.participants) {
      const entryId = options.emptyFirstRound && isEditableTreeSlot(gm.round, gm.bracket) ? null : p.entryId;
      await db.insert(matchParticipants).values({ matchId: id, slot: p.slot, entryId });
    }
  }

  if (options.emptyFirstRound) return { ok: true };

  // auto-resolve round-1 byes: a match with exactly one real entry advances it
  await resolveRoundOneByes(tournamentId);

  return { ok: true };
}

function isEditableTreeSlot(round: number, bracket: string): boolean {
  return round === 1 && (bracket === "winners" || bracket === "final");
}

async function ensureBracketEditable(tournamentId: number): Promise<ServiceResult> {
  const ms = await db.select({ id: matches.id, status: matches.status }).from(matches).where(eq(matches.tournamentId, tournamentId));
  if (ms.some((m) => m.status !== "pending")) return { ok: false, error: "Bracket-ul are deja rezultate/live. Regenerează înainte de modificări." };
  const parts = await db
    .select({
      score: matchParticipants.score,
      points: matchParticipants.points,
      placement: matchParticipants.placement,
      isWinner: matchParticipants.isWinner,
    })
    .from(matchParticipants)
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId));
  if (parts.some((p) => p.score != null || p.points != null || p.placement != null || p.isWinner)) {
    return { ok: false, error: "Bracket-ul are deja rezultate. Regenerează înainte de modificări." };
  }
  return { ok: true };
}

async function getEditableTreeSlots(tournamentId: number): Promise<BracketSlotRef[]> {
  const rows = await db
    .select({ matchId: matches.id, slot: matchParticipants.slot })
    .from(matchParticipants)
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId));
  const matchRows = await db
    .select({ id: matches.id, round: matches.round, bracket: matches.bracket })
    .from(matches)
    .where(eq(matches.tournamentId, tournamentId));
  const editableMatchIds = new Set(matchRows.filter((m) => isEditableTreeSlot(m.round, m.bracket)).map((m) => m.id));
  return rows
    .filter((r) => editableMatchIds.has(r.matchId))
    .map((r) => ({ matchId: r.matchId, slot: r.slot }))
    .sort((a, b) => a.matchId - b.matchId || a.slot - b.slot);
}

async function getRegisteredEntryIds(tournamentId: number): Promise<number[]> {
  const rows = await db
    .select({ id: tournamentEntries.id })
    .from(tournamentEntries)
    .where(eq(tournamentEntries.tournamentId, tournamentId));
  return rows.map((r) => r.id);
}

export async function assignBracketSlot(
  tournamentId: number,
  matchId: number,
  slot: number,
  entryId: number | null,
): Promise<ServiceResult> {
  const editable = await ensureBracketEditable(tournamentId);
  if (!editable.ok) return editable;
  const slots = await getEditableTreeSlots(tournamentId);
  const registered = await getRegisteredEntryIds(tournamentId);
  const current = await db
    .select({ matchId: matches.id, slot: matchParticipants.slot, entryId: matchParticipants.entryId })
    .from(matchParticipants)
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId));
  const editableKeys = new Set(slots.map((s) => `${s.matchId}:${s.slot}`));
  const assignments = current
    .filter((p) => editableKeys.has(`${p.matchId}:${p.slot}`))
    .map((p) => ({
      matchId: p.matchId,
      slot: p.slot,
      entryId: p.matchId === matchId && p.slot === slot ? entryId : p.entryId,
    }));
  const validation = validateSlotAssignments(slots, assignments, registered);
  if (!validation.ok) return validation;
  await setSlotEntry(matchId, slot, entryId);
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
  const editable = await ensureBracketEditable(tournamentId);
  if (!editable.ok) return editable;
  const slots = await getEditableTreeSlots(tournamentId);
  if (slots.length === 0) return { ok: false, error: "Generează mai întâi bracket-ul gol." };
  const registered = await getRegisteredEntryIds(tournamentId);
  if (!registered.includes(entryId)) return { ok: false, error: "Participant neînscris în turneu." };
  const editableKeys = new Set(slots.map((s) => `${s.matchId}:${s.slot}`));
  if (target && !editableKeys.has(`${target.matchId}:${target.slot}`)) {
    return { ok: false, error: "Slotul nu poate fi modificat." };
  }
  const current = await db
    .select({ matchId: matches.id, slot: matchParticipants.slot, entryId: matchParticipants.entryId })
    .from(matchParticipants)
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId));
  const assignments = current
    .filter((p) => editableKeys.has(`${p.matchId}:${p.slot}`))
    .map((p) => {
      const isTarget = target && p.matchId === target.matchId && p.slot === target.slot;
      if (isTarget) return { matchId: p.matchId, slot: p.slot, entryId };
      // clear the entry from wherever it was before
      if (p.entryId === entryId) return { matchId: p.matchId, slot: p.slot, entryId: null };
      return { matchId: p.matchId, slot: p.slot, entryId: p.entryId };
    });
  const validation = validateSlotAssignments(slots, assignments, registered);
  if (!validation.ok) return validation;
  const before = new Map(current.map((p) => [`${p.matchId}:${p.slot}`, p.entryId]));
  for (const a of assignments) {
    if (before.get(`${a.matchId}:${a.slot}`) !== a.entryId) {
      await setSlotEntry(a.matchId, a.slot, a.entryId);
    }
  }
  return { ok: true };
}

export async function randomizeBracketSlots(tournamentId: number): Promise<ServiceResult> {
  const editable = await ensureBracketEditable(tournamentId);
  if (!editable.ok) return editable;
  const slots = await getEditableTreeSlots(tournamentId);
  if (slots.length === 0) return { ok: false, error: "Generează mai întâi bracket-ul gol." };
  const entryIds = await getRegisteredEntryIds(tournamentId);
  if (entryIds.length < 2) return { ok: false, error: "Sunt necesari cel puțin 2 participanți înscriși." };
  const assignments = computeRandomSlotAssignments(entryIds, slots);
  const validation = validateSlotAssignments(slots, assignments, entryIds);
  if (!validation.ok) return validation;
  for (const assignment of assignments) {
    await setSlotEntry(assignment.matchId, assignment.slot, assignment.entryId);
  }
  await resolveRoundOneByes(tournamentId);
  return { ok: true };
}

export async function finalizeBracketSlots(tournamentId: number): Promise<ServiceResult> {
  const editable = await ensureBracketEditable(tournamentId);
  if (!editable.ok) return editable;
  const slots = await getEditableTreeSlots(tournamentId);
  if (slots.length === 0) return { ok: false, error: "Generează mai întâi bracket-ul gol." };
  const registered = await getRegisteredEntryIds(tournamentId);
  const current = await db
    .select({ matchId: matches.id, slot: matchParticipants.slot, entryId: matchParticipants.entryId })
    .from(matchParticipants)
    .innerJoin(matches, eq(matchParticipants.matchId, matches.id))
    .where(eq(matches.tournamentId, tournamentId));
  const editableKeys = new Set(slots.map((s) => `${s.matchId}:${s.slot}`));
  const assignments = current
    .filter((p) => editableKeys.has(`${p.matchId}:${p.slot}`))
    .map((p) => ({ matchId: p.matchId, slot: p.slot, entryId: p.entryId }));
  const validation = validateSlotAssignments(slots, assignments, registered);
  if (!validation.ok) return validation;
  const assigned = new Set(assignments.map((a) => a.entryId).filter((id): id is number => id != null));
  if (assigned.size !== registered.length) {
    return { ok: false, error: "Așază toți participanții în sloturi înainte de aplicare." };
  }
  await resolveRoundOneByes(tournamentId);
  return { ok: true };
}

async function resolveRoundOneByes(tournamentId: number): Promise<void> {
  const roundOne = await db
    .select({
      id: matches.id,
      nextMatchId: matches.nextMatchId,
      nextSlot: matches.nextSlot,
      round: matches.round,
      bracket: matches.bracket,
    })
    .from(matches)
    .where(eq(matches.tournamentId, tournamentId));

  for (const m of roundOne.filter((row) => isEditableTreeSlot(row.round, row.bracket))) {
    const parts = await db.select().from(matchParticipants).where(eq(matchParticipants.matchId, m.id));
    const real = parts.filter((p) => p.entryId !== null);
    if (real.length !== 1) continue;
    const winnerEntryId = real[0].entryId!;
    await db.update(matches).set({ status: "done", winnerEntryId }).where(eq(matches.id, m.id));
    await db.update(matchParticipants).set({ isWinner: true })
      .where(and(eq(matchParticipants.matchId, m.id), eq(matchParticipants.slot, real[0].slot)));
    if (m.nextMatchId && m.nextSlot != null) {
      await setSlotEntry(m.nextMatchId, m.nextSlot, winnerEntryId);
    }
  }
}

/** Record a head-to-head result, advance the winner, set champion on the final. */
export async function recordMatchResult(
  matchId: number, scoreA: number, scoreB: number,
): Promise<ServiceResult> {
  const [m] = await db.select().from(matches).where(eq(matches.id, matchId));
  if (!m) return { ok: false, error: "Meci inexistent." };

  const parts = await db.select().from(matchParticipants)
    .where(eq(matchParticipants.matchId, matchId));
  const bySlot = new Map(parts.map((p) => [p.slot, p]));
  const p1 = bySlot.get(1);
  const p2 = bySlot.get(2);
  if (!p1?.entryId || !p2?.entryId) return { ok: false, error: "Ambii participanți trebuie stabiliți înainte de scor." };
  if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0)
    return { ok: false, error: "Scorurile trebuie să fie numere întregi pozitive." };
  if (scoreA === scoreB) return { ok: false, error: "Scor egal, nu există câștigător." };

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, m.tournamentId));
  const [fmt] = t?.formatId
    ? await db.select().from(tournamentFormats).where(eq(tournamentFormats.id, t.formatId))
    : [undefined];
  const kind = fmt?.kind ?? "single_elim";
  const engine = getEngine(kind);
  const effect = engine.onResult({
    match: {
      round: m.round, bracket: m.bracket, position: m.position,
      nextMatchId: m.nextMatchId, nextSlot: m.nextSlot,
      loserNextMatchId: m.loserNextMatchId, loserNextSlot: m.loserNextSlot,
    },
    participants: [{ slot: 1, entryId: p1.entryId }, { slot: 2, entryId: p2.entryId }],
    scores: [{ slot: 1, score: scoreA }, { slot: 2, score: scoreB }],
  });

  for (const pp of effect.perParticipant) {
    await db.update(matchParticipants)
      .set({ score: pp.score, isWinner: pp.isWinner })
      .where(eq(matchParticipants.id, bySlot.get(pp.slot)!.id));
  }
  await db.update(matches).set({ status: "done", winnerEntryId: effect.winnerEntryId })
    .where(eq(matches.id, matchId));

  if (effect.advanceWinnerToMatchId != null && effect.advanceWinnerToSlot != null && effect.winnerEntryId != null) {
    await setSlotEntry(effect.advanceWinnerToMatchId, effect.advanceWinnerToSlot, effect.winnerEntryId);
  } else if (effect.winnerEntryId != null && m.bracket === "final") {
    // grand/final match → set tournament champion
    await setChampion(m.tournamentId, effect.winnerEntryId);
  }

  // double_elim: drop the loser into the losers bracket
  if (effect.advanceLoserToMatchId != null && effect.advanceLoserToSlot != null && effect.loserEntryId != null) {
    await setSlotEntry(effect.advanceLoserToMatchId, effect.advanceLoserToSlot, effect.loserEntryId);
  }

  await maybeSetStandingsChampion(m.tournamentId, kind);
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
  for (const pp of effect.perParticipant) {
    await db.update(matchParticipants)
      .set({ points: pp.score, placement: placeBySlot.get(pp.slot)!, isWinner: pp.isWinner })
      .where(eq(matchParticipants.id, bySlot.get(pp.slot)!.id));
  }
  await db.update(matches).set({ status: "done", winnerEntryId: effect.winnerEntryId }).where(eq(matches.id, matchId));
  await maybeSetStandingsChampion(m.tournamentId, kind);
  return { ok: true };
}

/** Set the entry occupying a specific (matchId, slot), inserting the participant row if absent. */
async function setSlotEntry(matchId: number, slot: number, entryId: number | null): Promise<void> {
  const rows = await db.select().from(matchParticipants).where(eq(matchParticipants.matchId, matchId));
  const existing = rows.find((p) => p.slot === slot);
  if (existing) {
    await db.update(matchParticipants).set({
      entryId,
      score: null,
      placement: null,
      points: null,
      isWinner: false,
    }).where(eq(matchParticipants.id, existing.id));
  } else {
    await db.insert(matchParticipants).values({ matchId, slot, entryId });
  }
}

async function setChampion(tournamentId: number, entryId: number): Promise<void> {
  const [entry] = await db.select().from(tournamentEntries).where(eq(tournamentEntries.id, entryId));
  if (!entry) return;
  await db.update(tournaments).set({
    winnerPlayerId: entry.playerId ?? null,
    winnerTeamId: entry.teamId ?? null,
  }).where(eq(tournaments.id, tournamentId));
}
