import Link from "next/link";
import { notFound } from "next/navigation";
import { getGamesMap } from "../../lib/db/queries/games";
import { getMatchDetail, getCommentaryForMatch } from "../../lib/db/queries/live";
import { youtubeIdFromUrl } from "../../lib/tournament/live";
import { Poller } from "../../components/Poller";
import "../live.css";

export const dynamic = "force-dynamic";

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const matchId = Number(id);
  if (!Number.isInteger(matchId)) notFound();
  const m = await getMatchDetail(matchId);
  if (!m) notFound();

  const [GAMES, comments] = await Promise.all([getGamesMap(), getCommentaryForMatch(matchId)]);
  const g = GAMES[m.game];
  const ytId = youtubeIdFromUrl(m.streamUrl);
  const stage = m.roundLabel ?? "Meci";
  const dateStr = m.startsAt
    ? m.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      {m.status !== "done" && <Poller />}
      <section className="page-hero">
        <h1>{m.a} <span className="accent">vs</span> {m.b}</h1>
        <p>{g?.short ?? m.game} · {stage} · BO{m.bestOf}</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section match-detail-section">
          <div className="match-board">
            <div className={`match-side${m.winnerSlot === 1 ? " is-winner" : ""}`}>
              <span className="name">{m.a}</span>
              <span className="score">{m.scoreMode === "winner_only" ? (m.winnerSlot === 1 ? "✓" : "–") : m.sa}</span>
            </div>
            <div className="match-mid">
              {m.status === "live" && <span className="match-status live"><span className="dot" />LIVE</span>}
              {m.status === "pending" && <span className="match-status">{dateStr ?? "Programat"}</span>}
              {m.status === "done" && <span className="match-status">Final</span>}
            </div>
            <div className={`match-side right${m.winnerSlot === 2 ? " is-winner" : ""}`}>
              <span className="name">{m.b}</span>
              <span className="score">{m.scoreMode === "winner_only" ? (m.winnerSlot === 2 ? "✓" : "–") : m.sb}</span>
            </div>
          </div>

          {ytId && (
            <div className="live-stage" style={{ marginTop: 24 }}>
              <iframe
                key={ytId}
                className="player"
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0`}
                title={`${m.a} vs ${m.b}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          )}

          <div className="live-cmt">
            <h2 className="ls-title" style={{ marginBottom: 4 }}>Desfășurare</h2>
            {comments.length === 0 ? (
              <p className="body-s" style={{ color: "var(--fg-4)" }}>Niciun update încă.</p>
            ) : (
              <ul className="live-cmt-list">
                {comments.map((c) => (
                  <li key={c.id} className={`live-cmt-item kind-${c.kind}`}>
                    <span className="live-cmt-time">
                      {c.createdAt.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    {c.body}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="match-detail-actions">
            <Link href="/live" className="ls-ghost-btn">← Live acum</Link>
            <Link href={`/turnee/${m.tournamentSlug}`} className="ls-ghost-btn">Turneul →</Link>
          </div>
        </section>
      </div>
    </>
  );
}
