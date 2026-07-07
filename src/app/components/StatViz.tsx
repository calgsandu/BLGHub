/** Vizualizări mici, fără dependențe: formă recentă W/L și bare de puncte. */

export function WinLossStrip({ form, label = "Formă recentă" }: { form: boolean[]; label?: string }) {
  if (form.length === 0) return null;
  return (
    <span className="wl-strip" role="img" aria-label={`${label}: ${form.map((w) => (w ? "V" : "Î")).join(" ")}`}>
      {form.map((won, i) => (
        <span key={i} className="wl-dot" data-win={won} title={won ? "Victorie" : "Înfrângere"}>
          {won ? "V" : "Î"}
        </span>
      ))}
    </span>
  );
}

export type PointsBar = { label: string; value: number };

/** Bar chart orizontal pentru puncte pe turneu. */
export function PointsBars({ bars, unit = "p" }: { bars: PointsBar[]; unit?: string }) {
  if (bars.length === 0) return null;
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <div className="pts-bars">
      {bars.map((b, i) => (
        <div key={i} className="pts-bar-row">
          <span className="pts-bar-label" title={b.label}>{b.label}</span>
          <span className="pts-bar-track" aria-hidden>
            <span className="pts-bar-fill" style={{ width: `${(b.value / max) * 100}%` }} />
          </span>
          <span className="pts-bar-value">{b.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

/** Inel procentual SVG (win rate). */
export function RateRing({ pct, label, size = 84 }: { pct: number; label: string; size?: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="rate-ring" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}: ${Math.round(clamped)}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-2)" strokeWidth="6" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="var(--blg-purple-400)" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ filter: "drop-shadow(0 0 4px rgba(139,92,246,0.55))" }}
        />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="rate-ring-num">
          {Math.round(clamped)}%
        </text>
      </svg>
      <span className="rate-ring-label">{label}</span>
    </div>
  );
}
