import Link from "next/link";
import { notFound } from "next/navigation";
import { gameArt } from "../../lib/steam";
import { getGamesMap } from "../../lib/db/queries/games";
import { getTournamentDetail } from "../../lib/db/queries/tournaments";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  return { title: tn ? `${tn.name} — BLG Hub` : "Turneu — BLG Hub" };
}

const PLACE_MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default async function TournamentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tn = await getTournamentDetail(slug);
  if (!tn) notFound();

  const GAMES = await getGamesMap();
  const g = GAMES[tn.gameSlug];
  const heroBg = tn.imageUrl ? `url(${tn.imageUrl})` : gameArt(g, "banner");
  const unit = tn.mode === "solo" ? "jucători" : "echipe";
  const dateStr = tn.startsAt
    ? tn.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";
  const isOpen = tn.status === "open" || tn.status === "closing";

  const meta: { k: string; v: string }[] = [
    { k: "Start", v: dateStr },
    { k: "Locație", v: tn.location ?? "—" },
    { k: "Fond premii", v: tn.prize ?? "—" },
    { k: "Taxă", v: tn.entryFee ?? "—" },
    { k: "Format", v: tn.format ?? "—" },
    {
      k: tn.participants != null ? "Participanți" : "Locuri",
      v: tn.participants != null ? String(tn.participants) : tn.maxSlots ? `Max ${tn.maxSlots} ${unit}` : "—",
    },
  ];

  return (
    <>
      <section className="td-hero" style={{ ["--card-tint" as string]: g?.tint } as React.CSSProperties}>
        <div className="td-hero-art" style={{ backgroundImage: heroBg }} aria-hidden />
        <div className="td-hero-inner">
          <Link href="/turnee" className="ls-ghost-btn td-back">← Toate turneele</Link>
          <div className="td-hero-tags">
            <span className="tnt-game-tag">{g?.short ?? tn.gameSlug} · {tn.mode === "solo" ? "SOLO" : "ECHIPĂ"}</span>
            {tn.status === "past" ? (
              <span className="tnt-pill closing">Încheiat</span>
            ) : (
              <span className="tnt-pill open">Înscrieri deschise</span>
            )}
          </div>
          <h1>{tn.name}</h1>
          {tn.description && <p className="td-desc">{tn.description}</p>}
        </div>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="td-meta-grid">
            {meta.map((m) => (
              <div className="td-meta" key={m.k}>
                <span className="k">{m.k}</span>
                <span className="v">{m.v}</span>
              </div>
            ))}
          </div>

          {tn.podium.length > 0 && (
            <div className="td-podium">
              <h2 className="ls-title">Podium</h2>
              <div className="td-podium-rows">
                {tn.podium.slice().sort((a, b) => a.place - b.place).map((p) => (
                  <div className="td-podium-row" key={p.place}>
                    <span className="td-medal">{PLACE_MEDAL[p.place] ?? `#${p.place}`}</span>
                    <span className="td-podium-name">{p.name}</span>
                    {p.detail && <span className="td-podium-detail">{p.detail}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {isOpen && (
            <Link href="/inregistrare" className="btn-primary td-cta">
              Înscrie-te<span className="arrow">→</span>
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
