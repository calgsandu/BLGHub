export const LIVE_MATCHES = [
  { game: "cs2",  a: "Nemesis", b: "RedLine", sa: 13, sb: 8,  map: "Mirage", stage: "semis" as const, viewers: "1 247", youtubeId: "dQw4w9WgXcQ" },
  { game: "dota", a: "Codru",   b: "Aurochs", sa: 1,  sb: 1,  map: "",       stage: "semis" as const, viewers: "842",   youtubeId: "jfKfPfyJRdk" },
  { game: "fc24", a: "BLG FC",  b: "Voltage", sa: 2,  sb: 2,  map: "",       stage: "final" as const, viewers: "533",   youtubeId: "5qap5aO4i9A" },
];

export type BracketMatch = { a: string; b: string; sa: number | string; sb: number | string; live?: boolean; done?: boolean };
export type BracketBundle = {
  tournamentId: number;
  game: string;
  title: string;
  format: string;
  rounds: { label: string; matches: BracketMatch[] }[];
};

export const BRACKETS: BracketBundle[] = [
  {
    tournamentId: 1,
    game: "cs2",
    title: "BLG Open Cup",
    format: "Dublu elim · BO3 din sferturi · BO5 finala",
    rounds: [
      {
        label: "Sferturi",
        matches: [
          { a: "Nemesis", b: "Steaua",  sa: 2, sb: 0, done: true },
          { a: "Voltage", b: "Aurochs", sa: 2, sb: 1, done: true },
          { a: "RedLine", b: "BLG FC",  sa: 2, sb: 0, done: true },
          { a: "Codru",   b: "Karpati", sa: 2, sb: 1, done: true },
        ],
      },
      {
        label: "Semifinale",
        matches: [
          { a: "Nemesis", b: "Voltage", sa: 2, sb: 0, done: true },
          { a: "RedLine", b: "Codru",   sa: 1, sb: 1, live: true },
        ],
      },
      {
        label: "Finală",
        matches: [{ a: "Nemesis", b: "?", sa: "—", sb: "—" }],
      },
    ],
  },
  {
    tournamentId: 2,
    game: "dota",
    title: "Aurochs League",
    format: "Single elim · BO3",
    rounds: [
      {
        label: "Sferturi",
        matches: [
          { a: "Codru",   b: "Aurochs",  sa: 2, sb: 1, done: true },
          { a: "BLG DC",  b: "Karpati",  sa: 2, sb: 0, done: true },
          { a: "Nemesis Dota", b: "Voltage", sa: "—", sb: "—" },
          { a: "Steaua",  b: "TBD",      sa: "—", sb: "—" },
        ],
      },
      {
        label: "Semifinale",
        matches: [
          { a: "Codru",  b: "BLG DC", sa: "—", sb: "—" },
          { a: "TBD",    b: "TBD",    sa: "—", sb: "—" },
        ],
      },
      {
        label: "Finală",
        matches: [{ a: "TBD", b: "TBD", sa: "—", sb: "—" }],
      },
    ],
  },
  {
    tournamentId: 4,
    game: "tekken",
    title: "BLG Fight Night",
    format: "Solo · Double elim · BO5",
    rounds: [
      {
        label: "Top 8",
        matches: [
          { a: "Ion Boroș",   b: "Sasha L.",  sa: 3, sb: 1, done: true },
          { a: "Max Rotari",  b: "Andrei P.", sa: 3, sb: 2, done: true },
          { a: "Vlad C.",     b: "Daniel M.", sa: 3, sb: 0, done: true },
          { a: "Sergiu T.",   b: "Octavian R.", sa: 3, sb: 2, done: true },
        ],
      },
      {
        label: "Semifinale",
        matches: [
          { a: "Ion Boroș", b: "Max Rotari", sa: 3, sb: 1, done: true },
          { a: "Vlad C.",   b: "Sergiu T.",  sa: 2, sb: 2, live: true },
        ],
      },
      {
        label: "Finală",
        matches: [{ a: "Ion Boroș", b: "?", sa: "—", sb: "—" }],
      },
    ],
  },
];

export const POSTS = [
  { id: 1, slug: "recap-blg-open-cup-6", gameId: "cs2",  date: "07 Mai 2026", read: "6 min", title: "Recap BLG Open Cup #6 — cum a câștigat Nemesis finala", excerpt: "Patru luni, 64 de meciuri, un singur trofeu. Cum a ajuns Nemesis pe scenă cu 0 hărți pierdute.", tag: "RECAP" },
  { id: 2, slug: "top-10-clutch",   gameId: "cs2",  date: "02 Mai 2026", read: "4 min", title: "Top 10 clutch-uri din playoff — caster picks", excerpt: "Selecția redacției pentru cele mai memorabile momente 1v3 și 1v4.", tag: "HIGHLIGHT" },
  { id: 3, slug: "aurochs-format",  gameId: "dota", date: "28 Apr 2026", read: "8 min", title: "Aurochs League — formatul nou explicat", excerpt: "Double elim, BO3 din semi, prize pool dublat. Iată ce înseamnă pentru jucători.", tag: "GUIDE" },
  { id: 4, slug: "ea-fc-derby",     gameId: "fc24", date: "20 Apr 2026", read: "5 min", title: "Chișinău Derby — cine joacă pentru coroană", excerpt: "32 de jucători, un singur titlu. Lista completă a participanților.", tag: "PREVIEW" },
];
