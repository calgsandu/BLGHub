import { normalizeAvatarConfig, type AvatarConfig } from "../lib/avatar";

type BlgAvatarProps = {
  config?: unknown;
  label?: string;
  size?: "md" | "lg";
};

/*
 * Avatarul BLG = un sprite pixel-art de 24×24, desenat ca SVG. Fostul avatar din
 * div-uri poziționate pe o pânză fixă de 240px se scala prin transform și se
 * rupea la unele combinații (părul lung acoperea ochii, tricoul negru dispărea).
 * Un SVG cu viewBox umple orice cutie, la orice mărime, fără clipping.
 */

type Seg = readonly [y: number, x0: number, x1: number];
const span = (y: number, x0: number, x1 = x0): Seg => [y, x0, x1];
const rows = (y0: number, y1: number, x0: number, x1 = x0): Seg[] =>
  Array.from({ length: y1 - y0 + 1 }, (_, i) => span(y0 + i, x0, x1));

const SKIN: Record<AvatarConfig["skin"], { base: string; shade: string; mouth: string }> = {
  light: { base: "#F1C9A5", shade: "#D6A37C", mouth: "#9A4F48" },
  warm: { base: "#DDA577", shade: "#BC8455", mouth: "#834033" },
  tan: { base: "#B57A4C", shade: "#935E36", mouth: "#5E2E22" },
  deep: { base: "#7B4B2F", shade: "#5E3620", mouth: "#34170E" },
};
const HAIR: Record<AvatarConfig["hairColor"], { base: string; shade: string }> = {
  black: { base: "#2A2331", shade: "#16111C" },
  brown: { base: "#6B3F26", shade: "#4B2B18" },
  white: { base: "#ECE8F4", shade: "#B9B1CA" },
  purple: { base: "#9B6BFA", shade: "#6B3ED6" },
  blue: { base: "#4A8BF5", shade: "#2E61C4" },
  red: { base: "#DE4B42", shade: "#A5302A" },
};
const JERSEY: Record<AvatarConfig["jersey"], { base: string; shade: string; trim: string }> = {
  purple: { base: "#7C3AED", shade: "#5B21B6", trim: "#D8CCFF" },
  cyan: { base: "#22B8CF", shade: "#15879A", trim: "#D9F7FC" },
  white: { base: "#ECE9F4", shade: "#BFB9D0", trim: "#7C3AED" },
  black: { base: "#2B2535", shade: "#1B1623", trim: "#A78BFA" },
  amber: { base: "#E8A24A", shade: "#B6782C", trim: "#FFF0D2" },
  magenta: { base: "#D070A4", shade: "#A14C7B", trim: "#FFD9EE" },
};
const EYE = "#1A1420";
const GEAR = "#2B2638";
const GEAR_HI = "#8B5CF6";

const HEAD: Seg[] = [span(5, 8, 15), ...rows(6, 13, 7, 16), span(14, 8, 15), span(15, 9, 14)];
const HEAD_SHADE: Seg[] = [...rows(7, 13, 16), span(14, 15), span(15, 14), span(12, 12)];
const EARS: Seg[] = [...rows(9, 11, 6), ...rows(9, 11, 17)];
const NECK: Seg[] = rows(16, 17, 10, 13);
const BODY: Seg[] = [span(18, 6, 17), span(19, 4, 19), ...rows(20, 23, 3, 20)];
const BODY_SHADE: Seg[] = [...rows(20, 23, 3, 4), ...rows(20, 23, 19, 20)];
const COLLAR: Seg[] = [span(18, 10, 13), span(19, 11, 12)];
const TRIM: Seg[] = [span(18, 9), span(18, 14), span(19, 10), span(19, 13), ...rows(20, 23, 11, 12)];

// [culoare principală, umbră] pe stil. Părul nu coboară niciodată pe rândul ochilor
// (y 9–11) în interiorul feței, doar pe margini (x 6–7, 16–17).
const HAIR_STYLES: Record<AvatarConfig["hair"], { base: Seg[]; shade: Seg[] }> = {
  crop: {
    base: [span(4, 8, 15), span(5, 7, 16), span(6, 7, 16), span(7, 7, 8), span(7, 15, 16)],
    shade: [span(4, 9), span(4, 13), span(6, 11, 12)],
  },
  fade: {
    base: [span(3, 9, 14), span(4, 8, 15), span(5, 8, 15)],
    shade: [span(5, 7), span(5, 16), span(6, 7, 8), span(6, 15, 16), span(7, 7), span(7, 16)],
  },
  waves: {
    base: [span(3, 8, 15), span(4, 7, 16), span(5, 7, 16), span(6, 7, 9), span(6, 11, 13), span(6, 15, 16), span(7, 7), span(7, 12), span(7, 16)],
    shade: [span(4, 9), span(4, 12), span(4, 15), span(5, 10), span(5, 13)],
  },
  long: {
    base: [span(3, 8, 15), span(4, 7, 16), span(5, 6, 17), span(6, 6, 10), span(6, 13, 17), ...rows(7, 16, 6, 7), ...rows(7, 16, 16, 17), span(17, 5, 7), span(17, 16, 18)],
    shade: [span(6, 11, 12), ...rows(9, 15, 7), ...rows(9, 15, 16)],
  },
  buzz: {
    base: [],
    shade: [span(4, 8, 15), span(5, 7, 16), span(6, 7, 8), span(6, 15, 16)],
  },
  undercut: {
    base: [span(2, 10, 15), span(3, 9, 16), span(4, 8, 16), span(5, 11, 16), span(6, 13, 16)],
    shade: [span(5, 7, 10), span(6, 7, 8), span(7, 7)],
  },
  curly: {
    base: [span(2, 8, 9), span(2, 11, 12), span(2, 14, 15), span(3, 7, 16), span(4, 6, 17), span(5, 6, 17), span(6, 6, 9), span(6, 11, 12), span(6, 14, 17), span(7, 6, 7), span(7, 16, 17), span(8, 6), span(8, 17)],
    shade: [span(3, 10), span(3, 13), span(4, 8), span(4, 12), span(4, 15), span(5, 10), span(5, 14)],
  },
  mohawk: {
    base: [span(0, 11, 12), ...rows(1, 4, 10, 13), span(5, 11, 12)],
    shade: [span(5, 7, 9), span(5, 14, 16), span(6, 7), span(6, 16)],
  },
};

const EYES: Record<AvatarConfig["eyes"], { eye: Seg[]; shade?: Seg[]; light?: Seg[] }> = {
  calm: { eye: [span(10, 9, 10), span(10, 13, 14)] },
  focus: { eye: [...rows(10, 11, 9, 10), ...rows(10, 11, 13, 14)], light: [span(10, 9), span(10, 13)] },
  sharp: { eye: [span(8, 8, 9), span(8, 14, 15), span(9, 10), span(9, 13), span(10, 9, 10), span(10, 13, 14)] },
  sleepy: { eye: [span(11, 9, 10), span(11, 13, 14)], shade: [span(10, 9, 10), span(10, 13, 14)] },
};
const MOUTH: Seg[] = [span(13, 11, 12)];

const HEADSET = {
  band: [span(3, 8, 15), span(4, 6, 7), span(4, 16, 17), ...rows(5, 7, 5), ...rows(5, 7, 18)],
  cup: [...rows(8, 12, 4, 6), ...rows(8, 12, 17, 19), span(13, 7, 9)],
  hi: [span(10, 4), span(10, 19), span(13, 10)],
};
const VISOR = {
  frame: [...rows(9, 10, 6), ...rows(9, 10, 17)],
  lens: rows(9, 10, 7, 16),
  glint: [span(9, 8, 10)],
};

type Grid = (string | null)[][];
function paint(grid: Grid, segs: readonly Seg[], color: string) {
  for (const [y, x0, x1] of segs) {
    if (y < 0 || y > 23) continue;
    for (let x = Math.max(0, x0); x <= Math.min(23, x1); x++) grid[y][x] = color;
  }
}

function sprite(a: AvatarConfig): Grid {
  const g: Grid = Array.from({ length: 24 }, () => Array<string | null>(24).fill(null));
  const skin = SKIN[a.skin];
  const hair = HAIR[a.hairColor];
  const jersey = JERSEY[a.jersey];

  paint(g, BODY, jersey.base);
  paint(g, BODY_SHADE, jersey.shade);
  paint(g, COLLAR, skin.shade);
  paint(g, TRIM, jersey.trim);
  paint(g, NECK, skin.shade);
  paint(g, EARS, skin.shade);
  paint(g, HEAD, skin.base);
  paint(g, HEAD_SHADE, skin.shade);

  const eyes = EYES[a.eyes];
  if (eyes.shade) paint(g, eyes.shade, skin.shade);
  paint(g, eyes.eye, EYE);
  if (eyes.light) paint(g, eyes.light, "#F4F1FF");
  paint(g, MOUTH, skin.mouth);

  const style = HAIR_STYLES[a.hair];
  paint(g, style.base, hair.base);
  paint(g, style.shade, hair.shade);

  if (a.gear === "headset") {
    paint(g, HEADSET.band, GEAR);
    paint(g, HEADSET.cup, GEAR);
    paint(g, HEADSET.hi, GEAR_HI);
  } else if (a.gear === "visor") {
    paint(g, VISOR.frame, GEAR);
    paint(g, VISOR.lens, "rgba(75,200,220,0.78)");
    paint(g, VISOR.glint, "rgba(255,255,255,0.7)");
  }
  return g;
}

/** Rânduri de aceeași culoare → un singur <rect>, ca SVG-ul să rămână mic. */
function toRects(g: Grid) {
  const out: { x: number; y: number; w: number; fill: string }[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < 24) {
      const fill = row[x];
      if (!fill) { x++; continue; }
      let end = x;
      while (end + 1 < 24 && row[end + 1] === fill) end++;
      out.push({ x, y, w: end - x + 1, fill });
      x = end + 1;
    }
  });
  return out;
}

const STRIPES = Array.from({ length: 13 }, (_, i) => -24 + i * 4);

function Backdrop({ kind }: { kind: AvatarConfig["background"] }) {
  switch (kind) {
    case "ring":
      return (
        <>
          <rect width="24" height="24" fill="#120E1C" />
          <circle cx="12" cy="11" r="9.2" fill="none" stroke="#8B5CF6" strokeOpacity="0.55" strokeWidth="1.2" />
        </>
      );
    case "split":
      return (
        <>
          <rect width="24" height="24" fill="#0D0B15" />
          <polygon points="0,0 24,0 0,24" fill="#221A38" />
        </>
      );
    case "void":
      return <rect width="24" height="24" fill="#07060C" />;
    case "diagonal":
      return (
        <>
          <rect width="24" height="24" fill="#120E1C" />
          {STRIPES.map((k) => (
            <polygon key={k} points={`${k},24 ${k + 1.4},24 ${k + 25.4},0 ${k + 24},0`} fill="#8B5CF6" fillOpacity="0.14" />
          ))}
        </>
      );
    case "scanline":
      return (
        <>
          <rect width="24" height="24" fill="#110D1A" />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} y={i * 2} width="24" height="0.5" fill="#A78BFA" fillOpacity="0.12" />
          ))}
        </>
      );
    case "grid":
    default:
      // Opțiunea „grid” rămâne în datele salvate; vizual e o strălucire, nu o grilă.
      return (
        <>
          <rect width="24" height="24" fill="#100C19" />
          <circle cx="12" cy="10" r="11" fill="#7C3AED" fillOpacity="0.12" />
          <circle cx="12" cy="10" r="7" fill="#8B5CF6" fillOpacity="0.14" />
        </>
      );
  }
}

export function BlgAvatar({ config, label = "Avatar BLG", size = "lg" }: BlgAvatarProps) {
  const avatar = normalizeAvatarConfig(config);
  const rects = toRects(sprite(avatar));
  const svg = (
    <svg
      className="blg-avatar"
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      preserveAspectRatio="xMidYMid slice"
    >
      <Backdrop kind={avatar.background} />
      <g shapeRendering="crispEdges">
        {rects.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w + 0.04} height="1.04" fill={r.fill} />
        ))}
      </g>
    </svg>
  );
  if (size === "md") return <span className="blg-avatar-frame-md">{svg}</span>;
  return svg;
}

export type { AvatarConfig };
