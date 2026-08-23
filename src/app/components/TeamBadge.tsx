import { cdn } from "../lib/img";

/** Logo echipă sau tile generat din tag/inițiale, în tenta CRT. */
export function TeamBadge({
  name, tag, logoUrl, size = 40,
}: {
  name: string;
  tag?: string | null;
  logoUrl?: string | null;
  size?: number;
}) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cdn(logoUrl, size)}
        alt=""
        width={size}
        height={size}
        className="team-badge"
        style={{ width: size, height: size }}
      />
    );
  }
  const initials = (tag?.trim() || name.trim().split(/\s+/).map((w) => w[0]).join(""))
    .slice(0, 3)
    .toUpperCase();
  // Nuanță stabilă per echipă, derivată din nume.
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      className="team-badge team-badge-gen"
      aria-hidden
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.32),
        ["--tb-hue" as string]: `${h}`,
      } as React.CSSProperties}
    >
      {initials}
    </span>
  );
}
