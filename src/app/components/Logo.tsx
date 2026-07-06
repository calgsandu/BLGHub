import Link from "next/link";

type Props = { variant?: "compact" | "stacked"; href?: string | null };

export function Logo({ variant = "compact", href = "/" }: Props) {
  const inner = (
    <img
      src="/logo-blghub.png"
      alt="BLG Hub — Esports in Moldova"
      className={`logo-img logo-img-${variant}`}
    />
  );

  if (href === null) return inner;
  return (
    <Link href={href} aria-label="BLG Hub" className="logo-link">
      {inner}
    </Link>
  );
}
