"use client";
import { useState } from "react";
import type { GameView } from "../lib/db/transforms";
import { STEAM_HEADER } from "../lib/steam";

type LiveMatch = {
  game: string;
  a: string;
  b: string;
  sa: number;
  sb: number;
  map: string;
  stage: "semis" | "final";
  viewers: string;
  youtubeId: string;
};

type Props = {
  GAMES: Record<string, GameView>;
  matches: LiveMatch[];
};

export default function LiveClient({ GAMES, matches }: Props) {
  const [idx, setIdx] = useState(0);
  if (!matches.length) return null;
  const m = matches[idx];
  const g = GAMES[m.game];

  return (
    <>
      <section className="page-hero">
        <div className="arena-grid" />
        <h1>Live <span className="accent">Acum</span></h1>
        <p>Urmărește meciurile sezonului direct de pe YouTube. Comentate în română.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="live-stage">
            <iframe
              key={m.youtubeId}
              className="player"
              src={`https://www.youtube-nocookie.com/embed/${m.youtubeId}?autoplay=0&rel=0`}
              title={`${m.a} vs ${m.b}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
            <div className="meta">
              <div>
                <div className="ls-eyebrow live"><span className="dot" />Live · {g?.short ?? m.game}</div>
                <h2>{m.a} <span style={{ color: "var(--fg-4)" }}>vs</span> {m.b}</h2>
                <div className="body-s mono" style={{ letterSpacing: "0.1em" }}>
                  {m.stage === "semis" ? "Semifinală" : "Finală"} · BO3{m.map ? ` · ${m.map}` : ""} · {m.viewers} spectatori
                </div>
              </div>
              <div className="ls-score">
                {m.sa}<span className="sep">—</span>{m.sb}
              </div>
            </div>
          </div>

          <div className="ls-head" style={{ marginTop: 32 }}>
            <div>
              <div className="ls-eyebrow">Alte stream-uri</div>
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
                  <div className="thumb" style={{ backgroundImage: gg?.steamAppId ? `url(${STEAM_HEADER(gg.steamAppId)})` : undefined }} />
                  <div className="title">{mm.a} vs {mm.b}</div>
                  <div className="sub">{gg?.short ?? mm.game} · {mm.viewers} viewers</div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
