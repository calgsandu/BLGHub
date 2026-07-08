"use client";
import Link from "next/link";
import { RefreshCw, Unlink } from "lucide-react";
import { refreshFaceit, unlinkFaceit } from "./actions";

type LinkedFaceit = {
  nickname: string;
  elo: number | null;
  level: number | null;
};

export function FaceitCard({ linked }: { linked: LinkedFaceit | null }) {
  if (linked) {
    return (
      <div className="acc-conn-row">
        <div className="acc-conn-info">
          <span className="acc-conn-provider">FACEIT</span>
          <span className="acc-conn-value">
            {linked.nickname}
            {linked.elo != null && <span className="acc-sub"> · {linked.elo} ELO</span>}
            {linked.level != null && (
              <span className={`lvl-badge lvl-${linked.level}`}>LVL {linked.level}</span>
            )}
          </span>
        </div>
        <div className="acc-conn-actions">
          <form action={refreshFaceit}>
            <button type="submit" className="acc-btn-ghost acc-btn-sm" title="Actualizează elo/level">
              <RefreshCw size={14} aria-hidden /> Actualizează
            </button>
          </form>
          <form action={unlinkFaceit}>
            <button type="submit" className="acc-btn-ghost acc-btn-sm" title="Dezleagă contul FACEIT">
              <Unlink size={14} aria-hidden /> Dezleagă
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="acc-conn-row" data-unlinked>
      <div className="acc-conn-info">
        <span className="acc-conn-provider">FACEIT</span>
        <span className="acc-sub">Neconectat</span>
      </div>
      <div className="acc-conn-actions">
        <Link href="/api/faceit/start" prefetch={false} className="acc-btn acc-btn-sm">
          Login cu FACEIT →
        </Link>
      </div>
    </div>
  );
}
