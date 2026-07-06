"use client";
import { useState } from "react";
import Link from "next/link";
import type { GameView } from "../lib/db/transforms";
import { gameArt } from "../lib/steam";
import { youtubeIdFromUrl } from "../lib/tournament/live";
import { ArcadeEmpty } from "../components/ArcadeEmpty";

export type LiveMatch = {
  matchId: number;
  game: string;
  a: string;
  b: string;
  sa: number;
  sb: number;
  stage: "semis" | "final";
  streamUrl: string | null;
  map?: string;
  viewers?: string;
};

type Cmt = { id: number; body: string; kind: string };

type Props = {
  GAMES: Record<string, GameView>;
  matches: LiveMatch[];
  commentsByMatch: Record<number, Cmt[]>;
};

export default function LiveClient({ GAMES, matches, commentsByMatch }: Props) {
  const [idx, setIdx] = useState(0);
  if (!matches.length) {
    return (
      <>
        <section className="page-hero">
          <h1>Live <span className="accent">Acum</span></h1>
        </section>
        <div className="ls-wrap">
          <ArcadeEmpty
            title="Ecranul e gol deocamdată"
            message="Streamul pornește când intră un meci. Până atunci, un pong."
            cta={{ href: "/turnee", label: "Vezi turneele" }}
          />
        </div>
      </>
    );
  }
  const m = matches[idx];
  const g = GAMES[m.game];
  const ytId = youtubeIdFromUrl(m.streamUrl);
  const comments = commentsByMatch[m.matchId] ?? [];

  return (
    <>
      <section className="page-hero">
        <h1>Live <span className="accent">Acum</span></h1>
        <p>Comentate în română.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="live-stage">
            {ytId ? (
              <iframe
                key={ytId}
                className="player"
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0`}
                title={`${m.a} vs ${m.b}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <div className="player player-empty">Stream indisponibil</div>
            )}
            <div className="meta">
              <div>
                <div className="ls-eyebrow live"><span className="dot" />Live · {g?.short ?? m.game}</div>
                <h2>{m.a} <span style={{ color: "var(--fg-4)" }}>vs</span> {m.b}</h2>
                <div className="body-s mono" style={{ letterSpacing: "0.1em" }}>
                  {m.stage === "semis" ? "Semifinală" : "Finală"} · BO3{m.map ? ` · ${m.map}` : ""}{m.viewers ? ` · ${m.viewers} spectatori` : ""}
                </div>
                <Link href={`/live/${m.matchId}`} className="ls-ghost-btn live-match-link">
                  Pagina meciului →
                </Link>
              </div>
              <div className="ls-score">
                {m.sa}<span className="sep">—</span>{m.sb}
              </div>
            </div>
          </div>

          {comments.length > 0 && (
            <div className="live-cmt">
              <ul className="live-cmt-list">
                {comments.map((c) => (
                  <li key={c.id} className={`live-cmt-item kind-${c.kind}`}>{c.body}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="ls-head" style={{ marginTop: 32 }}>
            <div>
              <h2 className="ls-title">Schimbă meciul</h2>
            </div>
          </div>
          <div className="live-list">
            {matches.map((mm, i) => {
              const gg = GAMES[mm.game];
              return (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={`stream-pick ${i === idx ? "active" : ""}`}
                >
                  <div className="thumb" style={{ backgroundImage: gameArt(gg, "banner") }} />
                  <div className="title">{mm.a} vs {mm.b}</div>
                  <div className="sub">{gg?.short ?? mm.game}{mm.viewers ? ` · ${mm.viewers} viewers` : ""}</div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
