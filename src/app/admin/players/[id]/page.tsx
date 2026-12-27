import { notFound } from "next/navigation";
import { getPlayerById } from "../../../lib/db/queries/players";
import { PlayerForm } from "../PlayerForm";
import { updatePlayer, syncPlayerFaceit } from "../actions";
import { requireAdmin } from "../../../lib/auth/session";

export const dynamic = "force-dynamic";

const MSG: Record<string, string> = {
  "no-nickname": "Adaugă întâi un nickname FACEIT și salvează.",
  "faceit-not-found": "Jucător FACEIT inexistent sau fără profil CS2.",
};

export default async function EditPlayer({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const player = await getPlayerById(Number(id));
  if (!player) notFound();
  return (
    <div>
      <h1>Editează: {player.name}</h1>
      {sp.error && MSG[sp.error] && <div className="adm-msg adm-msg-err">{MSG[sp.error]}</div>}
      {sp.ok === "faceit" && <div className="adm-msg adm-msg-ok">Stats FACEIT actualizate.</div>}
      <PlayerForm action={updatePlayer.bind(null, player.id)} player={player} />
      <div className="adm-card adm-card-pad" style={{ marginTop: "1rem" }}>
        <h3 style={{ margin: "0 0 .5rem" }}>FACEIT (CS2)</h3>
        <p className="adm-note">
          ELO: <strong>{player.faceitElo ?? "—"}</strong>, Nivel:{" "}
          <strong>{player.faceitSkillLevel ?? "—"}</strong>
        </p>
        <form action={syncPlayerFaceit.bind(null, player.id)}>
          <button type="submit" className="adm-btn adm-btn-ghost adm-btn-sm">
            Sincronizează din FACEIT
          </button>
        </form>
      </div>
    </div>
  );
}
