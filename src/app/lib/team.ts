// Placeholder BLG Hub roster — swap handles / real names / games when ready.
// `accent` drives the card glow + reveal color. `initials` shows on the mystery face.
export type PlayerStat = {
  label: string;
  value: string;
  meter: string;
};

export type Player = {
  id: string;
  handle: string; // nickname shown big
  name: string; // real name
  role: string;
  game: string; // label, e.g. "CS2"
  initials: string;
  accent: string; // hex
  status?: string; // standing line shown when no per-player stats exist
  stats: PlayerStat[];
};

// Real BLG ESPORTS CS2 roster (per #anunturi MPL qualifier post). No fabricated
// K/D — cards show role + standing; live FACEIT numbers live in the ranking.
export const TEAM: Player[] = [
  { id: "haru", handle: "Haru-22", name: "Haru-22", role: "Rifler", game: "CS2", initials: "HA", accent: "#7B2CFF", status: "Roster principal", stats: [] },
  { id: "darklin4k", handle: "DARK_lin4k", name: "DARK_lin4k", role: "AWPer", game: "CS2", initials: "DL", accent: "#5B8CFF", status: "Roster principal", stats: [] },
  { id: "abraham27", handle: "Abraham27", name: "Abraham27", role: "Entry", game: "CS2", initials: "AB", accent: "#FF5BA0", status: "Roster principal", stats: [] },
  { id: "baki", handle: "Baki", name: "Baki", role: "Support", game: "CS2", initials: "BA", accent: "#3FD08A", status: "Roster principal", stats: [] },
  { id: "dissoccio", handle: "Diss-OcciO", name: "Diss-OcciO", role: "Lurker", game: "CS2", initials: "DO", accent: "#FF8A3C", status: "Roster principal", stats: [] },
  { id: "khiuks", handle: "Khiuks", name: "Khiuks", role: "Founder", game: "CS2", initials: "KH", accent: "#C84BFF", status: "Substitute / Founder", stats: [] },
];
