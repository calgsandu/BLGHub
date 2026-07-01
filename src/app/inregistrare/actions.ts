"use server";
import { eq } from "drizzle-orm";
import { db } from "../lib/db/index";
import { registrations, tournaments } from "../lib/db/schema";
import type { RosterPlayer, RosterRole } from "../lib/db/schema";

export type RegistrationInput = {
  tournamentId: number;
  teamName?: string;
  teamTag?: string;
  teamLogoUrl?: string;
  captainName: string;
  contactEmail: string;
  contactPhone?: string;
  contactDiscord?: string;
  roster: { nickname: string; steam?: string; discord?: string; role: RosterRole }[];
  rulesAccepted: boolean;
};

export type SubmitState = { error?: string; ok?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v: string | undefined): string {
  return (v ?? "").trim();
}

export async function submitRegistration(
  _prev: SubmitState,
  input: RegistrationInput,
): Promise<SubmitState> {
  // Public endpoint — no auth, validate everything defensively.
  const [t] = await db.select().from(tournaments).where(eq(tournaments.id, input.tournamentId));
  if (!t) return { error: "Turneu inexistent." };
  if (t.status === "past" || t.status === "full") return { error: "Înscrierile la acest turneu sunt închise." };

  if (!input.rulesAccepted) return { error: "Trebuie să accepți regulamentul." };

  const captainName = clean(input.captainName);
  const contactEmail = clean(input.contactEmail);
  if (!captainName) return { error: "Numele căpitanului e obligatoriu." };
  if (!EMAIL_RE.test(contactEmail)) return { error: "Email de contact invalid." };

  const roster: RosterPlayer[] = (input.roster ?? [])
    .map((p) => ({
      nickname: clean(p.nickname),
      steam: clean(p.steam),
      discord: clean(p.discord),
      role: p.role,
    }))
    .filter((p) => p.nickname.length > 0);

  if (t.mode === "team") {
    const teamName = clean(input.teamName);
    if (!teamName) return { error: "Numele echipei e obligatoriu." };
    const main = roster.filter((p) => p.role !== "sub");
    if (main.length < 1) return { error: "Adaugă cel puțin un jucător în roster." };
    if (roster.filter((p) => p.role === "captain").length !== 1) {
      return { error: "Alege exact un căpitan în roster." };
    }
  } else {
    // Solo: synthesize a single roster entry from the captain if none given.
    if (roster.length === 0) {
      roster.push({ nickname: captainName, steam: clean(input.teamLogoUrl), discord: clean(input.contactDiscord), role: "captain" });
    }
  }

  try {
    await db.insert(registrations).values({
      tournamentId: t.id,
      mode: t.mode,
      teamName: t.mode === "team" ? clean(input.teamName) : null,
      teamTag: t.mode === "team" ? clean(input.teamTag) || null : null,
      teamLogoUrl: t.mode === "team" ? clean(input.teamLogoUrl) || null : null,
      captainName,
      contactEmail,
      contactPhone: clean(input.contactPhone) || null,
      contactDiscord: clean(input.contactDiscord) || null,
      roster,
      rulesAccepted: true,
    });
  } catch {
    return { error: "Nu s-a putut trimite înscrierea. Încearcă din nou." };
  }

  return { ok: true };
}
