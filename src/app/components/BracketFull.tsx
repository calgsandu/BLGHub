"use client";
import { Trophy } from "./Icons";
import { Fragment, useEffect, useRef, useState } from "react";
import type { PublicMatch } from "../lib/tournament/live";

const THIRD_PLACE = "Finala mică";

// Accepts anything shaped like rounds of matches — a live PublicBracketBundle
// or a tournament's stored bracketData.
type BracketRenderData = { rounds: { label: string; matches: PublicMatch[] }[] };

const isEmpty = (name: string) => name === "?" || name === "TBD" || name === "BYE";

function MatchCard({ m, accent }: { m: PublicMatch; accent?: "live" | "final" }) {
  const numA = typeof m.sa === "number";
  const numB = typeof m.sb === "number";
  const aWin = m.aWin ?? (numA && numB && (m.sa as number) > (m.sb as number));
  const bWin = m.bWin ?? (numA && numB && (m.sb as number) > (m.sa as number));
  return (
    <div className={`bk-match ${accent ?? ""}`} style={{ position: "relative" }}>
      <div className="bk-row">
        <span className={`bk-name ${aWin ? "win" : isEmpty(m.a) ? "muted" : ""}`}>{m.a}</span>
        <span className={`bk-score ${isEmpty(m.a) ? "muted" : ""}`}>{aWin && m.sa === "" ? "✓" : m.sa}</span>
      </div>
      <div className="bk-row">
        <span className={`bk-name ${bWin ? "win" : isEmpty(m.b) ? "muted" : ""}`}>{m.b}</span>
        <span className={`bk-score ${isEmpty(m.b) ? "muted" : ""}`}>{bWin && m.sb === "" ? "✓" : m.sb}</span>
      </div>
      {m.live && <span className="bk-live"><span className="pulse" />LIVE</span>}
      {accent === "final" && <span className="bk-trophy"><Trophy size={24} /></span>}
    </div>
  );
}

// Full multi-round bracket render shared by /bracket and the tournament detail page.
// On mobile each round snaps to one screen; the chip bar jumps between rounds and
// shows which one you're on (a wide bracket is otherwise a long blind scroll).
export function BracketFull({ bundle }: { bundle: BracketRenderData }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);

  // The third-place match is not a tree round — it is fed by the semifinal losers.
  // Keeping it in the column flow would push the final off the tree's centre line,
  // so it rides along in the final's column instead.
  const third = bundle.rounds.find((r) => r.label === THIRD_PLACE);
  const tree = bundle.rounds.filter((r) => r !== third);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const rounds = Array.from(el.querySelectorAll<HTMLElement>(".round"));
      if (!rounds.length) return;
      // Rect math, not offsetLeft: `.rounds` uses `display: contents` on mobile,
      // so the offsetParent chain is not something to rely on here.
      const start = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft || "0");
      let best = 0;
      let bestDist = Infinity;
      rounds.forEach((r, i) => {
        const d = Math.abs(r.getBoundingClientRect().left - start);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      setActive(best);
      // Keep the chip for the round you are on reachable — with 5+ rounds the
      // later chips start off-screen. Scroll only the chip bar: scrollIntoView
      // also scrolls the page, and this runs on load and on every resize (the
      // mobile URL bar collapsing mid-scroll), which yanked the page to the bracket.
      const nav = navRef.current;
      const chip = nav?.children[best] as HTMLElement | undefined;
      if (nav && chip) {
        const n = nav.getBoundingClientRect();
        const c = chip.getBoundingClientRect();
        if (c.left < n.left) nav.scrollLeft += c.left - n.left;
        else if (c.right > n.right) nav.scrollLeft += c.right - n.right;
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", read);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [bundle]);

  const goTo = (i: number) => {
    const el = scrollerRef.current;
    const round = el?.querySelectorAll<HTMLElement>(".round")[i];
    if (!el || !round) return;
    // Horizontal only: scrollIntoView would also move the page vertically.
    const start = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft || "0");
    el.scrollBy({ left: round.getBoundingClientRect().left - start, behavior: "smooth" });
  };

  return (
    <div className="bracket-wrap">
      {tree.length > 1 && (
        <nav className="bk-nav" aria-label="Runde" ref={navRef}>
          {tree.map((r, i) => (
            <button
              type="button"
              key={r.label}
              className={`bk-nav-chip${i === active ? " is-active" : ""}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
            >
              {r.label}
            </button>
          ))}
        </nav>
      )}
      <div className="bracket-full" ref={scrollerRef}>
        <div className="rounds">
          {tree.map((r, ri) => {
            const isLast = ri === tree.length - 1;
            const next = tree[ri + 1];
            // Only bridge a clean halving — anything else is not a tree and gets no lines.
            const pairs = next && next.matches.length * 2 === r.matches.length ? next.matches.length : 0;
            return (
              <Fragment key={r.label}>
                <div className={`round${isLast && third ? " has-third" : ""}`}>
                  <div className="round-label">{r.label}</div>
                  <div className="bk-matches">
                    {r.matches.map((m, i) => (
                      <MatchCard key={i} m={m} accent={m.live ? "live" : isLast ? "final" : undefined} />
                    ))}
                  </div>
                  {isLast && third && (
                    <div className="bk-third">
                      <div className="round-label">{third.label}</div>
                      {third.matches.map((m, i) => (
                        <MatchCard key={i} m={m} accent={m.live ? "live" : undefined} />
                      ))}
                    </div>
                  )}
                </div>
                {pairs > 0 && (
                  <div className="bk-links" aria-hidden>
                    <div className="round-label">&nbsp;</div>
                    <div className="bk-links-track" style={{ ["--n" as string]: r.matches.length }}>
                      {Array.from({ length: pairs }, (_, j) => <span key={j} />)}
                    </div>
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
