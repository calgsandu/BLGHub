"use server";
import { eq, and } from "drizzle-orm";
import { db } from "../../../lib/db/index";
import { registrations, tournaments, teamMembers, players } from "../../../lib/db/schema";
import { requireUser } from "../../../lib/auth/session";
import { createOrLinkPlayer } from "../../../lib/auth/player";
import { getPlayerByUserId, getMyTeams } from "../../../lib/db/queries/account";
import type { RosterPlayer } from "../../../lib/db/schema";

export type EnrollState = { error?: string; ok?: boolean };

export type EnrollInput = {
  tournamentId: number;
  teamId?: number; // pentru mode=team; absent = solo
  rulesAccepted: boolean;
};

export async function submitRegistrationLoggedIn(
  _prev: EnrollState,
  input: EnrollInput,
): Promise<EnrollState> {
  const user = await requireUser();
  await createOrLinkPlayer(user.id, user.email, user.name ?? user.email);
  const player = await getPlayerByUserId(user.id);
  if (!player) return { error: "Profilul nu a putut fi găsit. Completează-ți profilul mai întâi." };

  if (!input.rulesAccepted) return { error: "Trebuie să accepți regulamentul." };

  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, input.tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  if (t.status === "past" || t.status === "full") return { error: "Înscrierile la acest turneu sunt închise." };

  // Duplicat: același cont, același turneu
  const [dup] = await db
    .select({ id: registrations.id })
    .from(registrations)
    .where(and(eq(registrations.userId, user.id), eq(registrations.tournamentId, t.id)));
  if (dup) return { error: "Te-ai înscris deja la acest turneu." };

  try {
    if (t.mode === "solo") {
      const roster: RosterPlayer[] = [
        { nickname: player.gamertag ?? player.name, steam: "", discord: player.discord ?? "", role: "captain" },
      ];
      await db.insert(registrations).values({
        tournamentId: t.id,
        mode: "solo",
        userId: user.id,
        playerId: player.id,
        captainName: player.name,
        contactEmail: player.email ?? user.email,
        contactDiscord: player.discord ?? null,
        contactPhone: player.phone ?? null,
        roster,
        rulesAccepted: true,
      });
    } else {
      if (!input.teamId) return { error: "Alege echipa cu care te înscrii." };

      const myTeams = await getMyTeams(player.id);
      const team = myTeams.find((tm) => tm.id === input.teamId);
      if (!team) return { error: "Nu ești căpitanul acestei echipe." };

      const memberRows = await db
        .select({ nickname: players.gamertag, name: players.name, discord: players.discord, role: teamMembers.role })
        .from(teamMembers)
        .innerJoin(players, eq(teamMembers.playerId, players.id))
        .where(and(eq(teamMembers.teamId, input.teamId), eq(teamMembers.status, "active")));

      const roster: RosterPlayer[] = memberRows.map((m) => ({
        nickname: m.nickname ?? m.name,
        steam: "",
        discord: m.discord ?? "",
        role: m.role as RosterPlayer["role"],
      }));

      await db.insert(registrations).values({
        tournamentId: t.id,
        mode: "team",
        userId: user.id,
        playerId: player.id,
        teamId: input.teamId,
        teamName: team.name,
        teamTag: team.tag ?? null,
        captainName: player.name,
        contactEmail: player.email ?? user.email,
        contactDiscord: player.discord ?? null,
        contactPhone: player.phone ?? null,
        roster,
        rulesAccepted: true,
      });
    }
  } catch {
    return { error: "Înscrierea nu a putut fi procesată. Încearcă din nou." };
  }

  return { ok: true };
}
