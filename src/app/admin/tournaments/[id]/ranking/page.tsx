import { redirect } from "next/navigation";
import { requireAdmin } from "../../../../lib/auth/session";

// ponytail: tab merged into Meciuri (live); stub keeps old URLs working
export default async function RankingRedirect({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  redirect(`/admin/tournaments/${id}/live`);
}
