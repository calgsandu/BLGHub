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
  photo?: string; // cutout din /public/roster; lipsă = cardul arată inițialele
  bio?: string; // descriere scurtă, pe spatele cardului
  stats: PlayerStat[];
};

// Real BLG ESPORTS CS2 roster (per #anunturi MPL qualifier post). No fabricated
// K/D — cards show role + standing; live FACEIT numbers live in the ranking.
export const TEAM: Player[] = [
  { id: "haru", handle: "Haru-22", name: "Haru-22", role: "Rifler", game: "CS2", initials: "HA", accent: "#6B5797", status: "Roster principal", photo: "/roster/haru.webp", stats: [] },
  { id: "darklin4k", handle: "DARK_lin4k", name: "DARK_lin4k", role: "AWPer", game: "CS2", initials: "DL", accent: "#5E76A8", status: "Roster principal", photo: "/roster/lin4k.webp", stats: [] },
  { id: "abraham27", handle: "Abraham27", name: "Abraham27", role: "Entry", game: "CS2", initials: "AB", accent: "#C56E92", status: "Roster principal", photo: "/roster/abra.webp", stats: [] },
  { id: "baki", handle: "Baki", name: "Baki", role: "Support", game: "CS2", initials: "BA", accent: "#5FA98C", status: "Roster principal", photo: "/roster/baki.webp", stats: [] },
  { id: "wh1te", handle: "wh1te", name: "wh1te", role: "Lurker", game: "CS2", initials: "WH", accent: "#C58A56", status: "Roster principal", photo: "/roster/wh1te.webp", stats: [] },
  { id: "duke", handle: "Duke", name: "Duke", role: "Coach", game: "CS2", initials: "DU", accent: "#7FA8C5", status: "Staff", stats: [] },
  { id: "khiuks", handle: "Khiuks", name: "Khiuks", role: "Founder", game: "CS2", initials: "KH", accent: "#9A6BAE", status: "Substitute / Founder", stats: [] },
];
