import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/auth/session";

export default async function TournamentIndex({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  redirect(`/admin/tournaments/${id}/setup`);
}
