"use client";
import { useActionState } from "react";
import { RefreshCw, Unlink } from "lucide-react";
import {
  lookupFaceit, linkFaceit, refreshFaceit, unlinkFaceit,
  type FaceitLookupState,
} from "./actions";

type LinkedFaceit = {
  nickname: string;
  elo: number | null;
  level: number | null;
};

export function FaceitCard({ linked }: { linked: LinkedFaceit | null }) {
  const [lookup, lookupAction, looking] = useActionState<FaceitLookupState, FormData>(
    lookupFaceit,
    {},
  );
  const [linkState, linkAction, linking] = useActionState(linkFaceit, {});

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
        {!lookup.found ? (
          <form action={lookupAction} className="acc-conn-form">
            <input
              name="nickname"
              placeholder="Nickname FACEIT"
              autoComplete="off"
              aria-label="Nickname FACEIT"
            />
            <button type="submit" className="acc-btn acc-btn-sm" disabled={looking}>
              {looking ? "Caut…" : "Caută"}
            </button>
          </form>
        ) : (
          <form action={linkAction} className="acc-conn-preview">
            {lookup.found.avatar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={lookup.found.avatar} alt="" width={28} height={28} style={{ borderRadius: 4 }} />
            )}
            <span className="acc-conn-value">
              {lookup.found.nickname}
              {lookup.found.elo != null && <span className="acc-sub"> · {lookup.found.elo} ELO</span>}
              {lookup.found.level != null && (
                <span className={`lvl-badge lvl-${lookup.found.level}`}>LVL {lookup.found.level}</span>
              )}
              {lookup.found.country && <span className="acc-sub"> · {lookup.found.country.toUpperCase()}</span>}
            </span>
            <input type="hidden" name="nickname" value={lookup.found.nickname} />
            <button type="submit" className="acc-btn acc-btn-sm" disabled={linking}>
              {linking ? "Se leagă…" : "Ăsta e contul meu →"}
            </button>
          </form>
        )}
        {(lookup.error || linkState.error) && (
          <p className="acc-conn-error">{lookup.error ?? linkState.error}</p>
        )}
      </div>
    </div>
  );
}
