import "server-only";
import { faceitConfigured, getPlayer } from "./client";

/**
 * Curated roster of real Moldovan CS2 players on FACEIT.
 *
 * FACEIT's Data API has no "list players by country" endpoint — the country
 * ranking route 404s for cs2. This list is harvested from the EU cs2 ranking
 * (`scripts/faceit-md-roster.py`), which does expose each player's country, so
 * every entry is a real MD account. Keyed by `playerId` because nicknames
 * change; the nickname here is only a snapshot label.
 *
 * `elo`/`lvl` are last-known snapshots, used only when FACEIT gives us nothing
 * at all (no key / outage / rate limit) so the ladder still renders.
 * Refresh with: `python3 scripts/faceit-md-roster.py`
 */
export const MD_FACEIT_ROSTER: {
  playerId: string;
  nickname: string;
  elo: number;
  lvl: number;
  /** Eticheta afișată în locul nickname-ului FACEIT, pentru membrii BLG care
   *  sunt cunoscuți pe site sub alt nume. */
  display?: string;
}[] = [
  { playerId: "05203da6-441a-4383-9882-7a7e97df9684", nickname: "SuNFiX", elo: 3348, lvl: 10 },
  { playerId: "19ebd7be-bcc0-48ce-af04-ce7a3c6c9ad5", nickname: "polonick", elo: 3309, lvl: 10 },
  { playerId: "8e3c081f-5083-4ebc-9628-a085efb775bb", nickname: "Nx143", elo: 3272, lvl: 10 },
  { playerId: "2148ed19-15a3-4d2f-973e-4b7d6a29af6b", nickname: "AI-Bagheera", elo: 3191, lvl: 10 },
  { playerId: "2e0228fe-82cd-4e98-b73f-7b660e760b50", nickname: "hahanz0-", elo: 3173, lvl: 10 },
  { playerId: "6f31f30c-4a07-48b1-8896-2e7757bac9fa", nickname: "relaxoff", elo: 3169, lvl: 10 },
  { playerId: "e6e8487a-6f3c-47d1-b7b0-32990c546674", nickname: "AI-P7m", elo: 3163, lvl: 10 },
  { playerId: "a281154c-b5c4-4b42-807a-1f75f97ca203", nickname: "dENZY", elo: 3161, lvl: 10 },
  { playerId: "372d26b5-b799-4e96-9789-ee8da5d77639", nickname: "N1ghtMan-", elo: 3042, lvl: 10 },
  { playerId: "4d68a881-58f8-42e3-a738-6e95ef63a7a4", nickname: "swiftkxyo--", elo: 3020, lvl: 10 },
  { playerId: "80adebb7-5cb5-4121-9409-c8e2a390416f", nickname: "Abra27", elo: 3014, lvl: 10 },
  { playerId: "7edd72f1-e4f7-4b8d-9db1-2330e08f0841", nickname: "NOPiE", elo: 3008, lvl: 10 },
  { playerId: "062daf25-bc85-4e5c-a80f-81be81e7ad2c", nickname: "STEKLOPAAKET", elo: 3008, lvl: 10 },
  { playerId: "439e4486-7ce3-4602-9a51-9fad7004fd60", nickname: "shadowsoul", elo: 2986, lvl: 10 },
  { playerId: "9c37745c-079c-4b96-bfea-1521ea285dc7", nickname: "-RONDFER-", elo: 2937, lvl: 10 },
  { playerId: "3bf6ce21-dc10-4b56-8426-66c47669ec45", nickname: "LMS", elo: 2937, lvl: 10 },
  { playerId: "5fb7b6fd-1565-4642-b75d-9080d608938e", nickname: "wmel0n-", elo: 2932, lvl: 10 },
  { playerId: "f8a81540-b4e1-4d5b-968d-f1252f07bde0", nickname: "tapi4-", elo: 2931, lvl: 10 },
  { playerId: "3d75fbf1-5610-4c00-aa21-f7a89e595cfd", nickname: "d0g_w4ter", elo: 2921, lvl: 10 },
  { playerId: "b0683f51-3f8b-4b0c-a77c-d525ea899035", nickname: "_avi-", elo: 2919, lvl: 10 },
  { playerId: "2bb19b8f-4f13-4518-9ddb-0589a51bf958", nickname: "iwaitmyprime", elo: 2905, lvl: 10 },
  { playerId: "64fb3c45-6635-4236-afc5-ea1c055ed0ee", nickname: "Justarik", elo: 2890, lvl: 10 },
  { playerId: "168bddec-5e03-4de7-a4de-d57e3105ed14", nickname: "bezpontovuy", elo: 2857, lvl: 10 },
  { playerId: "a9cbbf2c-7e43-4678-a0b9-0c3cd95ee612", nickname: "Vor4yn-J", elo: 2844, lvl: 10 },
  // Adăugat manual: e MD și e în roster-ul BLG, dar a lipsit din harvest — fără
  // 5v5 recent pică din ranking-ul EU pe care îl paginează scriptul. Contul e
  // fostul "Lin4k_", redenumit; pe site rămâne DARK_lin4k.
  { playerId: "418fc810-fdf9-4c0f-82ba-d86c243a53f4", nickname: "Josl1n", elo: 2859, lvl: 10, display: "DARK_lin4k" },
];

export type MoldovaRankRow = {
  rank: number;
  playerId: string;
  nickname: string;
  avatar?: string;
  elo: number;
  skillLevel: number;
};

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) {
    out.push(...(await Promise.all(items.slice(i, i + limit).map(fn))));
  }
  return out;
}

/**
 * Live top-N ladder of Moldovan FACEIT players (cs2 ELO).
 */
export async function getMoldovaRanking(limit = 10): Promise<MoldovaRankRow[]> {
  const live = faceitConfigured()
    ? await mapLimit(MD_FACEIT_ROSTER, 4, (entry) => getPlayer(entry.playerId))
    : [];

  // Only accounts that still exist, still play cs2 and are still MD make the
  // ladder — a deleted or moved profile drops out instead of showing its stale
  // snapshot as if it were live.
  const rows = live.flatMap((p, i) => {
    const cs2 = p?.games?.cs2;
    if (!p || !cs2 || p.country?.toLowerCase() !== "md") return [];
    return [
      {
        playerId: p.player_id,
        nickname: MD_FACEIT_ROSTER[i]?.display ?? p.nickname,
        avatar: p.avatar || undefined,
        elo: cs2.faceit_elo,
        skillLevel: cs2.skill_level,
      },
    ];
  });

  // ponytail: snapshot only when FACEIT gave us nothing at all (no key, outage,
  // rate limit) — never mixed in per player, that is how ghosts got ranked.
  const out = rows.length
    ? rows
    : MD_FACEIT_ROSTER.map((e) => ({
        playerId: e.playerId,
        nickname: e.display ?? e.nickname,
        avatar: undefined,
        elo: e.elo,
        skillLevel: e.lvl,
      }));

  out.sort((a, b) => b.elo - a.elo);
  return out.slice(0, limit).map((r, i) => ({ rank: i + 1, ...r }));
}
