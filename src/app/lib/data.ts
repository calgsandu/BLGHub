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

// Real recaps sourced from the BLG Hub Discord #anunturi channel.
export const POSTS = [
  {
    id: 1, slug: "recap-ea-fc-world-cup", gameId: "eafc26", image: "/games/eafc26.jpg",
    date: "27 Iun 2026", read: "4 min", tag: "RECAP",
    title: "EA FC 26 World Cup Edition — Blanaru Rareș, campion 1v1",
    excerpt: "27 de participanți, naționale trase la sorți, OVR 95. iRares câștigă finala 4–3 cu Bulat Mihai.",
    body: [
      "Ediția World Cup a turneului EA FC 26 1v1 a adus 27 de participanți la iziPlay Gaming Club. Fiecare jucător a primit o naționala aleatoriu la extragere și a jucat cu ea pe tot parcursul turneului, pe Kick-Off cu setarea OVR Mode 95.",
      "S-a jucat pe grupe, apoi play-off până la finală. Blanaru Rareș (iRares) a avut un parcurs foarte bun și a câștigat finala 4–3 cu Bulat Mihai (mbullat7).",
      "Pe locul 2, Bulat Mihai — la un gol de încă un trofeu, detronat pentru prima dată după ce câștigase toate turneele EA FC organizate de BLG. Locul 3 a mers la Alex Armașu, învingător clar în meciul pentru bronz, 5–1.",
    ],
  },
  {
    id: 2, slug: "recap-ea-fc-duo-summer-cup", gameId: "eafc26", image: "/games/eafc26.jpg",
    date: "30 Mai 2026", read: "3 min", tag: "RECAP",
    title: "EA FC 26 DUO Summer Cup — mbullat7 & Britman, campionii 2v2",
    excerpt: "24 de echipe, regula One-Time Use, fond 5 000 lei la iziPlay.",
    body: [
      "Turneul de 2v2 EA FC 26 de la iziPlay a adunat 24 de echipe, în format grupe + play-off, cu regula specială One-Time Use: fiecare echipă putea fi folosită o singură dată pe tot parcursul evenimentului.",
      "Marii campioni au fost mbullat7 și Britman. Pe locul 2 s-au clasat iRares și Victor Cebanov.",
      "Mulțumiri comunității pentru atmosfera din sală și partenerilor care fac evenimentele posibile: iziPlay și FB Kits.",
    ],
  },
  {
    id: 3, slug: "blg-esports-mpl-playoff", gameId: "cs2", image: "/games/cs2.jpg",
    date: "30 Mai 2026", read: "5 min", tag: "ECHIPĂ",
    title: "BLG ESPORTS, calificare în play-off la MPL x Razer x Ultra",
    excerpt: "Patru victorii curate în runda a treia de calificări duc BLG ESPORTS în play-off.",
    body: [
      "După ce au ratat la limită calificarea în prima etapă, băieții de la BLG ESPORTS, susținuți de BLG Hub, s-au mobilizat pentru runda a treia de calificări și au obținut biletul pentru play-off.",
      "Drumul lor a fost o serie curată de patru victorii: 13–6 cu Yalovenskie, 13–11 cu Madness Team, 13–9 cu IZI x BLG și 13–6 cu Clash Royale.",
      "Roster: Haru-22, DARK_lin4k, Abraham27, Baki, Diss-OcciO și Khiuks (substitute).",
    ],
  },
  {
    id: 4, slug: "comunicat-mpl-retragere", gameId: "cs2", image: "/games/cs2.jpg",
    date: "06 Iun 2026", read: "4 min", tag: "COMUNICAT",
    title: "Comunicat: retragerea din MPL x Ultra x Razer și turneul-răspuns",
    excerpt: "După un caz de match-fixing nerezolvat, patru echipe se retrag și organizează propriul turneu corect.",
    body: [
      "În urma evenimentelor de la turneul MPL x Ultra x Razer, echipele BLG ESPORTS, Immortals, Wenzo și 400kg au anunțat retragerea comună din competiție.",
      "Motivul: o echipă implicată într-un caz de match-fixing a fost sancționată, dar meciurile afectate nu au fost rejucate, lăsând rezultate compromise să influențeze parcursul competiției.",
      "Răspunsul a venit pe server: sâmbătă, 13 iunie, cele patru echipe au organizat un turneu CS2 propriu — semifinale BO3 de la 11:00, finala mică și mare BO5 de la 15:00, totul live. „Noi știm de care parte vrem să fim.”",
    ],
  },
] as const;
