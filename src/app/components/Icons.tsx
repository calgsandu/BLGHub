/*
 * Iconițele de trofeu/medalie sunt sprite-uri pixel-art 16×16, în aceeași limbă
 * cu avatarul BLG și cu estetica arcade — nu glife lucide subțiri și nici emoji.
 * Fiecare rând al hărții e un șir: un caracter = un pixel, „.” = transparent.
 */

type Palette = Record<string, string>;

/** Rândurile devin dreptunghiuri: pixelii vecini de aceeași culoare se unesc. */
function PixelSprite({ map, palette, size, label, className }: { map: readonly string[]; palette: Palette; size: number | string; label?: string; className?: string }) {
  const rects: React.ReactElement[] = [];
  map.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let end = x;
      while (row[end + 1] === c) end++;
      if (palette[c]) rects.push(<rect key={`${y}-${x}`} x={x} y={y} width={end - x + 1} height={1} fill={palette[c]} />);
      x = end + 1;
    }
  });
  return (
    <svg
      className={className ? `px-icon ${className}` : "px-icon"}
      width={size}
      height={size}
      viewBox={`0 0 ${map[0].length} ${map.length}`}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects}
    </svg>
  );
}

const TROPHY = [
  "................",
  "..HHHHHHHHHHHH..",
  "GGGHWGGGGGGGDGGG",
  "G..HWGGGGGGGD..G",
  "G..HGGGGGGGGD..G",
  ".G.GHGGGGGGDD.G.",
  "..GGGHGGGGGDDG..",
  "....GGGGGGDD....",
  ".....GGGGDD.....",
  "......GGDD......",
  ".......GD.......",
  ".......GD.......",
  ".....HGGGDD.....",
  "....GGGGGGDD....",
  "....SSSSSSSS....",
  "................",
];
const GOLD: Palette = { H: "#FFF1B8", W: "#FFFFFF", G: "#E9C56B", D: "#C4983F", S: "#8A5A12" };

export function Trophy({ size = "1em", label, className }: { size?: number | string; label?: string; className?: string }) {
  return <PixelSprite map={TROPHY} palette={GOLD} size={size} label={label} className={className} />;
}

const MEDAL = [
  "..AAA......BBB..",
  "...AAA....BBB...",
  "....AAA..BBB....",
  ".....AAABBB.....",
  "......OOOO......",
  "....OOHHFFOO....",
  "...OHHFFFFFFO...",
  "..OHHFFFFFFFSO..",
  "..OHFFFFFFFFSO..",
  "..OHFFFFFFFFSO..",
  "..OHFFFFFFFFSO..",
  "..OHFFFFFFFFSO..",
  "..OFFFFFFFFSSO..",
  "...OFFFFFFSSO...",
  "....OOFSSSOO....",
  "......OOOO......",
];
// Cifra (4×6) stă pe fața medaliei, de la coloana 6, rândul 7.
const DIGITS: Record<number, readonly string[]> = {
  1: [".NN.", "NNN.", ".NN.", ".NN.", ".NN.", "NNNN"],
  2: ["NNN.", "...N", ".NN.", "N...", "N...", "NNNN"],
  3: ["NNN.", "...N", ".NN.", "...N", "...N", "NNN."],
};
const RIBBON = { A: "#8B5CF6", B: "#5B21B6" };
const METAL: Record<number, Palette> = {
  1: { ...RIBBON, O: "#8A5A12", H: "#FFF1B8", F: "#E9C56B", S: "#C4983F", N: "#6B420A" },
  2: { ...RIBBON, O: "#58616F", H: "#FFFFFF", F: "#C9CED6", S: "#A3AAB6", N: "#3A424E" },
  3: { ...RIBBON, O: "#6E3A17", H: "#F4C39A", F: "#CC8B53", S: "#A86A38", N: "#4F260C" },
};

function medalMap(place: 1 | 2 | 3): string[] {
  return MEDAL.map((row, y) => {
    const d = DIGITS[place][y - 7];
    return d ? row.slice(0, 6) + [...d].map((c, i) => (c === "N" ? "N" : row[6 + i])).join("") + row.slice(10) : row;
  });
}

/** Medalia locului 1–3; restul locurilor rămân „#N”. */
export function PlaceMedal({ place, size = "1em" }: { place: number; size?: number | string }) {
  if (place !== 1 && place !== 2 && place !== 3) return <span>{`#${place}`}</span>;
  return <PixelSprite map={medalMap(place)} palette={METAL[place]} size={size} label={`Locul ${place}`} />;
}

/** Triunghiul „play” din ecranul Pong; caracterul ▶ devine emoji pe iOS. */
export function PixelPlay({ size = "0.8em" }: { size?: number | string }) {
  return <PixelSprite map={["X...", "XX..", "XXX.", "XXXX", "XXX.", "XX..", "X..."]} palette={{ X: "currentColor" }} size={size} />;
}
