"use client";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const TABS = [
  { seg: "setup", label: "Setup" },
  { seg: "participants", label: "Participanți" },
  { seg: "bracket", label: "Bracket" },
  { seg: "live", label: "Live" },
  { seg: "results", label: "Rezultate" },
  { seg: "ranking", label: "Ranking" },
] as const;

export function WorkspaceTabs({ id }: { id: number }) {
  const active = useSelectedLayoutSegment() ?? "setup";
  return (
    <nav className="adm-tabs">
      {TABS.map((t) => (
        <Link
          key={t.seg}
          href={`/admin/tournaments/${id}/${t.seg}`}
          className={`adm-tab${active === t.seg ? " is-active" : ""}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
