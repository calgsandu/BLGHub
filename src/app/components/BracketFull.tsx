import { Trophy } from "lucide-react";
import type { PublicMatch } from "../lib/tournament/live";

// Accepts anything shaped like rounds of matches — a live PublicBracketBundle
// or a tournament's stored bracketData.
type BracketRenderData = { rounds: { label: string; matches: PublicMatch[] }[] };

function MatchCard({ m, accent }: { m: PublicMatch; accent?: "live" | "final" }) {
  const numA = typeof m.sa === "number";
  const numB = typeof m.sb === "number";
  const aWin = m.aWin ?? (numA && numB && (m.sa as number) > (m.sb as number));
  const bWin = m.bWin ?? (numA && numB && (m.sb as number) > (m.sa as number));
  return (
    <div className={`bk-match ${accent ?? ""}`} style={{ position: "relative" }}>
      <div className="bk-row">
        <span className={`bk-name ${aWin ? "win" : m.a === "?" || m.a === "TBD" ? "muted" : ""}`}>{m.a}</span>
        <span className={`bk-score ${m.a === "?" || m.a === "TBD" ? "muted" : ""}`}>{aWin && m.sa === "" ? "✓" : m.sa}</span>
      </div>
      <div className="bk-row">
        <span className={`bk-name ${bWin ? "win" : m.b === "?" || m.b === "TBD" ? "muted" : ""}`}>{m.b}</span>
        <span className={`bk-score ${m.b === "?" || m.b === "TBD" ? "muted" : ""}`}>{bWin && m.sb === "" ? "✓" : m.sb}</span>
      </div>
      {m.live && <span className="bk-live"><span className="pulse" />LIVE</span>}
      {accent === "final" && <span className="bk-trophy"><Trophy size={20} aria-hidden /></span>}
    </div>
  );
}

// Full multi-round bracket render shared by /bracket and the tournament detail page.
export function BracketFull({ bundle }: { bundle: BracketRenderData }) {
  return (
    <div className="bracket-full">
      <div className="rounds">
        {bundle.rounds.map((r) => {
          const isFinal = r.label === "Finală";
          return (
            <div className="round" key={r.label}>
              <div>
                <div className="round-label">{r.label}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: isFinal ? 16 : 24 }}>
                  {r.matches.map((m, i) => (
                    <MatchCard key={i} m={m} accent={m.live ? "live" : isFinal ? "final" : undefined} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
