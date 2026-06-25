export type StandingsParticipant = {
  entryId: number | null;
  name: string;
  score: number | null;
  placement: number | null;
  points: number | null;
  isWinner: boolean;
};
export type StandingsMatch = { status: string; bracket: string; participants: StandingsParticipant[] };
export type StandingRow = {
  entryId: number | null; name: string;
  played: number; wins: number; draws: number; losses: number;
  points: number; scoreFor: number; scoreAgainst: number; rank: number;
};

function blankRow(entryId: number | null, name: string): StandingRow {
  return { entryId, name, played: 0, wins: 0, draws: 0, losses: 0, points: 0, scoreFor: 0, scoreAgainst: 0, rank: 0 };
}

function rankRows(rows: StandingRow[], cmp: (a: StandingRow, b: StandingRow) => number): StandingRow[] {
  const sorted = [...rows].sort(cmp);
  sorted.forEach((r, i) => { r.rank = i + 1; });
  return sorted;
}

export function roundRobinStandings(matches: StandingsMatch[]): StandingRow[] {
  const rows = new Map<number, StandingRow>();
  const ensure = (p: StandingsParticipant) => {
    if (p.entryId == null) return null;
    if (!rows.has(p.entryId)) rows.set(p.entryId, blankRow(p.entryId, p.name));
    return rows.get(p.entryId)!;
  };
  for (const m of matches) {
    if (m.status !== "done") { m.participants.forEach(ensure); continue; }
    const [a, b] = m.participants;
    const ra = ensure(a), rb = ensure(b);
    if (!ra || !rb) continue;
    const sa = a.score ?? 0, sb = b.score ?? 0;
    ra.played++; rb.played++;
    ra.scoreFor += sa; ra.scoreAgainst += sb;
    rb.scoreFor += sb; rb.scoreAgainst += sa;
    if (sa === sb) { ra.draws++; rb.draws++; ra.points += 1; rb.points += 1; }
    else if (sa > sb) { ra.wins++; ra.points += 3; rb.losses++; }
    else { rb.wins++; rb.points += 3; ra.losses++; }
  }
  return rankRows([...rows.values()], (x, y) =>
    y.points - x.points || y.wins - x.wins ||
    (y.scoreFor - y.scoreAgainst) - (x.scoreFor - x.scoreAgainst) || x.name.localeCompare(y.name));
}

export function brPointsStandings(matches: StandingsMatch[]): StandingRow[] {
  const rows = new Map<number, StandingRow>();
  const ensure = (p: StandingsParticipant) => {
    if (p.entryId == null) return null;
    if (!rows.has(p.entryId)) rows.set(p.entryId, blankRow(p.entryId, p.name));
    return rows.get(p.entryId)!;
  };
  for (const m of matches) {
    if (m.status !== "done") { m.participants.forEach(ensure); continue; }
    for (const p of m.participants) {
      const r = ensure(p);
      if (!r) continue;
      r.played++;
      r.points += p.points ?? 0;
      if (p.isWinner) r.wins++;
    }
  }
  return rankRows([...rows.values()], (x, y) =>
    y.points - x.points || y.wins - x.wins || x.name.localeCompare(y.name));
}
