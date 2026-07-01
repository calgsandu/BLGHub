"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type CommandItem = {
  type: "nav" | "action" | "player" | "team" | "game" | "tournament";
  label: string;
  sub?: string;
  href: string;
  keywords?: string;
};

const TYPE_LABEL: Record<CommandItem["type"], string> = {
  nav: "Navigare",
  action: "Acțiune",
  player: "Jucător",
  team: "Echipă",
  game: "Joc",
  tournament: "Turneu",
};

const TYPE_ORDER: CommandItem["type"][] = ["action", "nav", "tournament", "player", "team", "game"];

function score(item: CommandItem, q: string): number {
  if (!q) return item.type === "nav" || item.type === "action" ? 2 : 1;
  const hay = `${item.label} ${item.sub ?? ""} ${item.keywords ?? ""}`.toLowerCase();
  const idx = hay.indexOf(q);
  if (idx === -1) return -1;
  // earlier match + label-start match rank higher
  return 100 - idx + (item.label.toLowerCase().startsWith(q) ? 50 : 0);
}

export function CommandPalette({ index }: { index: CommandItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const openPalette = useCallback(() => {
    setQ("");
    setSel(0);
    setOpen(true);
  }, []);

  // ⌘K / Ctrl-K toggles; "/" opens when not typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => {
          if (!o) {
            setQ("");
            setSel(0);
          }
          return !o;
        });
        return;
      }
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (e.key === "/" && tag !== "input" && tag !== "textarea" && !open) {
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openPalette]);

  // Expose a global opener so the topbar button can trigger it.
  useEffect(() => {
    (window as unknown as { __openCmdK?: () => void }).__openCmdK = openPalette;
    return () => { delete (window as unknown as { __openCmdK?: () => void }).__openCmdK; };
  }, [openPalette]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const scored = index
      .map((it) => ({ it, s: score(it, needle) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => {
        if (b.s !== a.s) return b.s - a.s;
        return TYPE_ORDER.indexOf(a.it.type) - TYPE_ORDER.indexOf(b.it.type);
      })
      .slice(0, 40)
      .map((r) => r.it);
    return scored;
  }, [q, index]);

  const go = (item?: CommandItem) => {
    const target = item ?? results[sel];
    if (!target) return;
    setOpen(false);
    router.push(target.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  };

  useEffect(() => {
    listRef.current?.querySelector('[data-sel="1"]')?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;

  return (
    <div className="cmdk-overlay" onMouseDown={() => setOpen(false)}>
      <div className="cmdk-panel" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <div className="cmdk-input-row">
          <svg className="cmdk-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" />
          </svg>
          <input
            ref={inputRef}
            className="cmdk-input"
            placeholder="Sari la o secțiune sau caută orice…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKeyDown}
          />
          <kbd className="cmdk-esc">esc</kbd>
        </div>
        <div className="cmdk-list" ref={listRef}>
          {results.length === 0 ? (
            <div className="cmdk-empty">Niciun rezultat pentru „{q}”.</div>
          ) : (
            results.map((it, i) => (
              <button
                key={`${it.type}-${it.href}-${i}`}
                className={`cmdk-item${i === sel ? " is-sel" : ""}`}
                data-sel={i === sel ? 1 : 0}
                onMouseMove={() => setSel(i)}
                onClick={() => go(it)}
              >
                <span className={`cmdk-kind kind-${it.type}`}>{TYPE_LABEL[it.type]}</span>
                <span className="cmdk-label">{it.label}</span>
                {it.sub && <span className="cmdk-sub">{it.sub}</span>}
              </button>
            ))
          )}
        </div>
        <div className="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navighează</span>
          <span><kbd>↵</kbd> deschide</span>
          <span><kbd>⌘</kbd><kbd>K</kbd> oricând</span>
        </div>
      </div>
    </div>
  );
}

export function CommandPaletteTrigger() {
  return (
    <button
      type="button"
      className="cmdk-trigger"
      onClick={() => (window as unknown as { __openCmdK?: () => void }).__openCmdK?.()}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" />
      </svg>
      <span>Caută…</span>
      <kbd>⌘K</kbd>
    </button>
  );
}
