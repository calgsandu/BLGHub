import Link from "next/link";
import { notFound } from "next/navigation";
import { getRegistrationById } from "../../../lib/db/queries/registrations";
import { RegistrationActions } from "../RegistrationActions";
import { requireAdmin } from "../../../lib/auth/session";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = { captain: "Căpitan", player: "Jucător", sub: "Rezervă" };

export default async function RegistrationDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const reg = await getRegistrationById(Number(id));
  if (!reg) notFound();

  return (
    <div>
      <div className="adm-page-head">
        <div>
          <h1>{reg.mode === "team" ? (reg.teamName ?? "Înscriere") : reg.captainName}</h1>
          <p>{reg.tournamentName}, {reg.mode === "team" ? "echipă" : "solo"}</p>
        </div>
        <Link href="/admin/registrations" className="adm-btn adm-btn-ghost adm-btn-sm">← Toate</Link>
      </div>

      <div className="adm-card adm-card-pad">
        <dl style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: "10px 16px", margin: 0 }}>
          {reg.mode === "team" && reg.teamTag && (<><dt className="muted">Tag</dt><dd style={{ margin: 0 }}>{reg.teamTag}</dd></>)}
          <dt className="muted">{reg.mode === "team" ? "Căpitan" : "Jucător"}</dt><dd style={{ margin: 0 }}>{reg.captainName}</dd>
          <dt className="muted">Email</dt><dd style={{ margin: 0 }}>{reg.contactEmail}</dd>
          {reg.contactPhone && (<><dt className="muted">Telefon</dt><dd style={{ margin: 0 }}>{reg.contactPhone}</dd></>)}
          {reg.contactDiscord && (<><dt className="muted">Discord</dt><dd style={{ margin: 0 }}>{reg.contactDiscord}</dd></>)}
          {reg.teamLogoUrl && (<><dt className="muted">Logo</dt><dd style={{ margin: 0 }}><a href={reg.teamLogoUrl} target="_blank" rel="noreferrer">{reg.teamLogoUrl}</a></dd></>)}
          {reg.rejectReason && (<><dt className="muted">Motiv respingere</dt><dd style={{ margin: 0 }}>{reg.rejectReason}</dd></>)}
        </dl>
      </div>

      {reg.roster.length > 0 && (
        <div className="adm-table-wrap" style={{ marginTop: 20 }}>
          <table className="adm-table">
            <thead><tr><th>Nickname</th><th>Steam / FACEIT</th><th>Discord</th><th>Rol</th></tr></thead>
            <tbody>
              {reg.roster.map((p, i) => (
                <tr key={i}>
                  <td>{p.nickname}</td>
                  <td className="muted">{p.steam || "—"}</td>
                  <td className="muted">{p.discord || "—"}</td>
                  <td className="muted">{ROLE_LABEL[p.role] ?? p.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RegistrationActions id={reg.id} state={reg.state} />
    </div>
  );
}
