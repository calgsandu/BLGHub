// Small monochrome game marks for chips. currentColor → tints with --card-tint.
// Simplified, recognizable per game; not official brand assets.

type IconProps = { size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

// CS2 — crosshair
function Cs2({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Dota 2 — crossed swords
function Dota2({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <path d="M5 4l9 9M3.5 5.5L5 4l1.5 1.5M14 13l2.5 2.5a1.8 1.8 0 0 1-2.5 2.5L11.5 15.5" />
      <path d="M19 4l-9 9M20.5 5.5L19 4l-1.5 1.5M10 13l-2.5 2.5a1.8 1.8 0 0 0 2.5 2.5L12.5 15.5" />
    </svg>
  );
}

// UFC — the octagon cage
function Ufc({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <polygon points="20.3,15.4 15.4,20.3 8.6,20.3 3.7,15.4 3.7,8.6 8.6,3.7 15.4,3.7 20.3,8.6" />
      <path d="M9 9v3.5a3 3 0 0 0 6 0V9" />
    </svg>
  );
}

// EA FC 26 — football
function Eafc26({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <polygon points="12,8.8 15,11 13.9,14.6 10.1,14.6 9,11" fill="currentColor" stroke="none" />
      <path d="M12 8.8V4M15 11l4-1.5M13.9 14.6l2.6 3.4M10.1 14.6l-2.6 3.4M9 11L5 9.5" />
    </svg>
  );
}

// Clash Royale — crown
function ClashRoyale({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <path d="M4 18l-1-9 5 4 4-7 4 7 5-4-1 9z" />
      <path d="M4 18h16" />
    </svg>
  );
}

// Tekken 8 — flame
function Tekken8({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <path d="M12 2c1.2 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2.2-4.2 0 1.4.9 2.2 1.8 2.2 0-3-2-4.2 1-8z" />
    </svg>
  );
}

// Rainbow Six — hex emblem
function R6({ size = 15 }: IconProps) {
  return (
    <svg {...base(size)} aria-hidden>
      <polygon points="12,3 19.8,9 19.8,15 12,21 4.2,15 4.2,9" />
      <circle cx="12" cy="12" r="2.6" />
      <circle cx="12" cy="12" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

const LOGOS: Record<string, (p: IconProps) => React.ReactElement> = {
  cs2: Cs2,
  dota2: Dota2,
  ufc: Ufc,
  eafc26: Eafc26,
  clashroyale: ClashRoyale,
  tekken8: Tekken8,
  r6: R6,
};

export function GameLogo({ slug, size = 15 }: { slug: string; size?: number }) {
  const Logo = LOGOS[slug];
  if (!Logo) return <span className="dot" />;
  return <Logo size={size} />;
}
