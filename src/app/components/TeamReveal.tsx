"use client";
import { useRef, useState, type CSSProperties } from "react";
import type { Player } from "../lib/team";
import { useCoverflow } from "../lib/useCoverflow";

function PlayerCard({ p }: { p: Player }) {
  const [flipped, setFlipped] = useState(false);
  const ref = useRef<HTMLButtonElement | null>(null);
  const style = { "--accent": p.accent } as CSSProperties & Record<string, string>;

  const onClick = () => {
    const el = ref.current;
    // On mobile coverflow, a non-centered card centers itself instead of flipping.
    if (el && window.matchMedia("(max-width: 760px)").matches) {
      const cf = Number(getComputedStyle(el).getPropertyValue("--cf") || "1");
      if (cf < 0.75) {
        el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
        return;
      }
    }
    setFlipped((f) => !f);
  };

  return (
    <button
      ref={ref}
      type="button"
      className="flip-card"
      data-flipped={flipped}
      aria-pressed={flipped}
      aria-label={`${p.handle} — ${p.role}, ${p.game}`}
      onClick={onClick}
      style={style}
    >
      <div className="flip-inner">
        <div className="flip-face flip-front">
          <div className="holo-sheen" aria-hidden />
          <span className="flip-game">{p.game}</span>
          <span className="flip-mark">{p.initials}</span>
          <span className="flip-role">{p.role}</span>
          <span className="flip-hint">Tap pentru reveal</span>
        </div>
        <div className="flip-face flip-back">
          <span className="flip-back-glow" aria-hidden />
          <span className="flip-avatar">{p.initials}</span>
          <span className="flip-kicker">{p.game} / {p.role}</span>
          <span className="flip-handle">{p.handle}</span>
          <span className="flip-name">{p.name}</span>
          {p.stats.length > 0 ? (
            <span className="flip-stats">
              {p.stats.map((stat) => (
                <span className="flip-stat" key={stat.label}>
                  <span className="flip-stat-top">
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                  </span>
                  <span className="flip-stat-bar" aria-hidden>
                    <i style={{ "--w": stat.meter } as CSSProperties} />
                  </span>
                </span>
              ))}
            </span>
          ) : (
            p.status && <span className="flip-status">{p.status}</span>
          )}
        </div>
      </div>
    </button>
  );
}

export function TeamReveal({ players, limit }: { players: Player[]; limit?: number }) {
  const list = limit ? players.slice(0, limit) : players;
  const trackRef = useRef<HTMLDivElement | null>(null);
  useCoverflow(trackRef);
  return (
    <div className="team-grid" ref={trackRef}>
      {list.map((p) => (
        <PlayerCard key={p.id} p={p} />
      ))}
    </div>
  );
}
