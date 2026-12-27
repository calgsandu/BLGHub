import { eq, desc } from "drizzle-orm";
import { db } from "../index";
import { registrations, tournaments } from "../schema";
import type { Registration } from "../schema";

export type RegistrationView = Registration & { tournamentName: string };

export async function getRegistrations(
  status?: "pending" | "approved" | "rejected",
): Promise<RegistrationView[]> {
  const rows = await db
    .select({ reg: registrations, tournamentName: tournaments.name })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .orderBy(desc(registrations.createdAt));
  return rows
    // Drafturile au tot status "pending", dar echipa nu le-a trimis: apar doar la „Toate”.
    .filter((r) => !status || (r.reg.status === status && !["draft", "complete"].includes(r.reg.state)))
    .map((r) => ({ ...(r.reg as Registration), tournamentName: r.tournamentName }));
}

export async function getRegistrationById(id: number): Promise<RegistrationView | undefined> {
  const [row] = await db
    .select({ reg: registrations, tournamentName: tournaments.name })
    .from(registrations)
    .innerJoin(tournaments, eq(registrations.tournamentId, tournaments.id))
    .where(eq(registrations.id, id));
  if (!row) return undefined;
  return { ...(row.reg as Registration), tournamentName: row.tournamentName };
}

export async function countPendingRegistrations(): Promise<number> {
  const rows = await db
    .select({ status: registrations.status })
    .from(registrations);
  return rows.filter((r) => r.status === "pending").length;
}
