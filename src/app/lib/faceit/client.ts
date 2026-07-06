import "server-only";
import type { FaceitPlayer } from "./types";
import { parseCs2Stats, type FaceitCs2Stats } from "./stats";

const BASE = "https://open.faceit.com/data/v4";

function key(): string | undefined {
  return process.env.FACEIT_API_KEY?.trim() || undefined;
}

export function faceitConfigured(): boolean {
  return !!key();
}

async function get<T>(path: string): Promise<T | null> {
  const k = key();
  if (!k) return null;
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${k}`, Accept: "application/json" },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getPlayer(playerId: string): Promise<FaceitPlayer | null> {
  return get<FaceitPlayer>(`/players/${encodeURIComponent(playerId)}`);
}

export async function getPlayerByNickname(nickname: string): Promise<FaceitPlayer | null> {
  return get<FaceitPlayer>(`/players?nickname=${encodeURIComponent(nickname)}`);
}

export async function getCs2Stats(faceitId: string): Promise<FaceitCs2Stats | null> {
  const data = await get<{ lifetime?: Record<string, string> }>(
    `/players/${encodeURIComponent(faceitId)}/stats/cs2`,
  );
  return parseCs2Stats(data?.lifetime);
}

type SubsResponse = {
  items?: Array<{
    roster?: Array<{ player_id?: string; nickname?: string }>;
    user?: { id?: string; nickname?: string };
  }>;
};

export async function getRosterMembers(
  championshipId: string,
): Promise<{ player_id: string; nickname: string }[]> {
  const data = await get<SubsResponse>(
    `/championships/${encodeURIComponent(championshipId)}/subscriptions?offset=0&limit=50`,
  );
  if (!data?.items) return [];
  const out: { player_id: string; nickname: string }[] = [];
  for (const item of data.items) {
    if (Array.isArray(item.roster)) {
      for (const m of item.roster) {
        if (m.player_id) out.push({ player_id: m.player_id, nickname: m.nickname ?? "" });
      }
    } else if (item.user?.id) {
      out.push({ player_id: item.user.id, nickname: item.user.nickname ?? "" });
    }
  }
  // de-dupe by player_id
  return [...new Map(out.map((m) => [m.player_id, m])).values()];
}
