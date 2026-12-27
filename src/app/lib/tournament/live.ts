export function youtubeIdFromUrl(url: string | null): string | null {
  if (!url) return null;
  const patterns = [
    /[?&]v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
    /\/embed\/([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  return null;
}

export function liveStageLabel(roundLabel: string | null, bracket: string): "semis" | "final" {
  if (bracket === "final") return "final";
  // "final" only when not part of "semifinal" — require a word boundary before it.
  if (roundLabel && /(^|[^a-z])final/i.test(roundLabel)) return "final";
  return "semis";
}

export type PublicBracketRow = {
  tournamentId: number;
  game: string;
  title: string;
  format: string;
  round: number;
  roundLabel: string | null;
  position: number;
  status: "pending" | "live" | "done";
  slot: number | null;
  name: string | null;
  score: number | null;
  isWinner?: boolean | null;
  scoreMode?: "score" | "winner_only";
};
export type PublicMatch = {
  a: string; b: string; sa: number | string; sb: number | string;
  live?: boolean; done?: boolean; aWin?: boolean; bWin?: boolean;
};
export type PublicBracketBundle = {
  tournamentId: number;
  game: string;
  title: string;
  format: string;
  rounds: { label: string; matches: PublicMatch[] }[];
};

export function groupPublicBracket(rows: PublicBracketRow[]): PublicBracketBundle[] {
  const byTournament = new Map<number, PublicBracketRow[]>();
  for (const r of rows) {
    const arr = byTournament.get(r.tournamentId) ?? [];
    arr.push(r);
    byTournament.set(r.tournamentId, arr);
  }

  const bundles: PublicBracketBundle[] = [];
  for (const [tournamentId, trows] of byTournament) {
    const head = trows[0];
    const roundNums = [...new Set(trows.map((r) => r.round))].sort((a, b) => a - b);
    const rounds = roundNums.map((round) => {
      const rr = trows.filter((r) => r.round === round);
      const positions = [...new Set(rr.map((r) => r.position))].sort((a, b) => a - b);
      const matches = positions.filter((pos) => (
        rr.some((r) => r.position === pos && (r.name !== null || r.status !== "done"))
      )).map((pos): PublicMatch => {
        const mr = rr.filter((r) => r.position === pos);
        const p1 = mr.find((r) => r.slot === 1);
        const p2 = mr.find((r) => r.slot === 2);
        const status = mr[0]?.status ?? "pending";
        const done = status === "done";
        const winnerOnly = mr[0]?.scoreMode === "winner_only";
        const nobody = done ? "BYE" : "TBD"; // un loc gol într-un meci închis nu mai e „de stabilit”
        const hasScore = (p: typeof p1) => done && p?.score != null && !winnerOnly;
        return {
          a: p1?.name ?? nobody,
          b: p2?.name ?? nobody,
          // winner-only tournaments: no score on the public bracket, just the winner highlight
          sa: hasScore(p1) ? (p1!.score as number) : winnerOnly && done ? "" : "—",
          sb: hasScore(p2) ? (p2!.score as number) : winnerOnly && done ? "" : "—",
          live: status === "live",
          done,
          aWin: done ? !!p1?.isWinner : undefined,
          bWin: done ? !!p2?.isWinner : undefined,
        };
      });
      return { label: rr[0]?.roundLabel ?? `Runda ${round}`, matches };
    }).filter((r) => r.matches.length > 0);
    bundles.push({ tournamentId, game: head.game, title: head.title, format: head.format, rounds });
  }
  return bundles;
}
