import Link from "next/link";
import { cdn, IMG_W } from "../lib/img";

type Props = { variant?: "compact" | "stacked"; href?: string | null };

export function Logo({ variant = "compact", href = "/" }: Props) {
  const inner = (
    <img
      src={cdn("/logo-blghub.png", IMG_W.logo)}
      alt="BLG Hub (blghub) — esports în Moldova"
      width={451}
      height={303}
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
