"use client";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const TABS = [
  { seg: "setup", label: "Setup", hint: "date & format" },
  { seg: "bracket", label: "Bracket & Meciuri", hint: "sloturi, scor live, rezultate" },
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
          aria-current={active === t.seg ? "page" : undefined}
        >
          <span>{t.label}</span>
          <small>{t.hint}</small>
        </Link>
      ))}
    </nav>
  );
}
