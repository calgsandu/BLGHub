import Link from "next/link";

type Props = { variant?: "compact" | "stacked"; href?: string | null };

export function Logo({ variant = "compact", href = "/" }: Props) {
  const inner =
    variant === "stacked" ? (
      <span className="logo-stacked">
        <span className="logo-blg">BLG</span>
        <span className="logo-hub">HUB</span>
        <span className="logo-tag">ESPORTS IN MOLDOVA</span>
      </span>
    ) : (
      <span className="logo-compact">
        <span className="logo-blg">BLG</span>
        <span className="logo-hub">HUB</span>
        <span className="logo-tag">ESPORTS IN MOLDOVA</span>
      </span>
    );

  if (href === null) return inner;
  return (
    <Link href={href} aria-label="BLG Hub" className="logo-link">
      {inner}
    </Link>
  );
}
