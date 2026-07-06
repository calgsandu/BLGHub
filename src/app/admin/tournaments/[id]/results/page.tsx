import { redirect } from "next/navigation";

// ponytail: tab merged into Bracket & Meciuri; stub keeps old URLs working
export default async function ResultsRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/tournaments/${id}/bracket`);
}
