import { notFound } from "next/navigation";
import { getTournamentById } from "../../../../lib/db/queries/tournaments";
import { FaceitRanking } from "../../../../components/FaceitRanking";
import { recalcRanking } from "./actions";

export const dynamic = "force-dynamic";

export default async function RankingTab({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ recalc?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const t = await getTournamentById(Number(id));
  if (!t) notFound();
  const gameKey = t.faceitGameKey || "cs2";
  return (
    <div>
      <h2>Puncte ranking BLG</h2>
      <p className="adm-note">
        Calculează punctele de clasament pentru jucători din rezultatele acestui turneu.
        Punctele se scalează după mărimea turneului. Recalcularea înlocuiește punctele anterioare.
      </p>
      {sp.recalc === "err" && <div className="adm-msg adm-msg-err">Recalcularea a eșuat (turneu inexistent).</div>}
      {sp.recalc && sp.recalc !== "err" && (
        <div className="adm-msg adm-msg-ok">Ranking recalculat — {sp.recalc} înregistrări jucător actualizate.</div>
      )}
      <form action={recalcRanking.bind(null, t.id)} style={{ margin: "12px 0 28px" }}>
        <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">Recalculează puncte ranking</button>
      </form>

      <h2>Ranking FACEIT</h2>
      <p className="adm-note">
        Clasamentul jucătorilor din championship-ul FACEIT legat de acest turneu, sortat după ELO.
      </p>
      <FaceitRanking championshipId={t.faceitChampionshipId ?? null} gameKey={gameKey} />
    </div>
  );
}
