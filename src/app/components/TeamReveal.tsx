"use client";
import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import type { Player } from "../lib/team";
import { cdn } from "../lib/img";
import { useCoverflow } from "../lib/useCoverflow";

function PlayerCard({ p, eager }: { p: Player; eager?: boolean }) {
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
      aria-label={`${p.handle} ${p.role}, ${p.game}`}
      onClick={onClick}
      style={style}
    >
      <div className="flip-inner">
        <div className="flip-face flip-front">
          {p.photo ? (
            <Image
              className="flip-photo"
              // Cloudinary își face singur mărimile; optimizatorul Next îl refuză cu 400.
              unoptimized={!p.photo.startsWith("/")}
              src={p.photo.startsWith("/") ? p.photo : cdn(p.photo, 360)}
              alt={`${p.handle}, jucător ${p.game} BLG Hub`}
              width={720}
              height={960}
              sizes="(max-width: 760px) 72vw, (max-width: 1100px) 33vw, 320px"
              priority={eager}
            />
          ) : (
            <span className="flip-mark">{p.initials}</span>
          )}
          <span className="flip-front-caption">
            <span className="flip-handle-front">{p.handle}</span>
            <span className="flip-role">{p.role}</span>
          </span>
        </div>
        <div className="flip-face flip-back" aria-hidden>
          <span className="flip-back-glow" aria-hidden />
          <span className="flip-avatar">{p.initials}</span>
          <span className="flip-kicker">{p.role}, {p.game}</span>
          <span className="flip-handle">{p.handle}</span>
          {p.name !== p.handle && <span className="flip-name">{p.name}</span>}
          {p.bio && <span className="flip-bio">{p.bio}</span>}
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

/** `aboveFold` = pe /echipa cardurile sunt primul lucru din pagină, deci primele
 *  poze se încarcă eager (altfel LCP-ul așteaptă lazy-load-ul). */
export function TeamReveal({
  players, limit, aboveFold,
}: { players: Player[]; limit?: number; aboveFold?: boolean }) {
  const list = limit ? players.slice(0, limit) : players;
  const trackRef = useRef<HTMLDivElement | null>(null);
  useCoverflow(trackRef);
  return (
    <div className="team-grid" ref={trackRef}>
      {list.map((p, i) => (
        <PlayerCard key={p.id} p={p} eager={aboveFold && i < 3} />
      ))}
    </div>
  );
}
