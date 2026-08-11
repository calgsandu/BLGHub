"use client";
import { Unlink } from "lucide-react";
import { FaceitMark } from "../components/BrandMarks";
import { unlinkFaceit } from "./actions";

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
          <span className="acc-conn-provider acc-conn-provider-faceit">
            <FaceitMark />
            FACEIT
          </span>
          <span className="acc-conn-value">
            {linked.nickname}
            {linked.elo != null && <span className="acc-sub"> · {linked.elo} ELO</span>}
            {linked.level != null && (
              <span className={`lvl-badge lvl-${linked.level}`}>LVL {linked.level}</span>
            )}
          </span>
        </div>
        <div className="acc-conn-actions">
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
        <span className="acc-conn-provider acc-conn-provider-faceit">
          <FaceitMark />
          FACEIT
        </span>
        <span className="acc-sub">Neconectat</span>
      </div>
      <div className="acc-conn-actions">
        <a href="/api/faceit/start" className="acc-btn acc-btn-sm acc-btn-faceit">
          <FaceitMark />
          Conectează FACEIT
        </a>
      </div>
    </div>
  );
}
