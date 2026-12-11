"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { PlayerFace } from "../components/PlayerFace";

export type DirectoryPlayer = {
  id: number;
  slug: string;
  tag: string;
  name: string;
  faceitNickname: string | null;
  faceitElo: number | null;
  faceitLevel: number | null;
  avatarUrl: string | null;
  avatarConfig: unknown;
  points: number;
};

// „Stângaciu” găsit și cu „stangaciu”: fără diacritice, fără majuscule.
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Lista de jucători cu căutare pe loc (gamertag, nume, FACEIT) — fără a dezactiva ISR-ul paginii pe server. */
export function PlayerDirectory({ players, initialQuery = "" }: { players: DirectoryPlayer[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    if (initialQuery) return;
    const syncFromUrl = () => {
      const urlQ = new URLSearchParams(window.location.search).get("q") ?? "";
      setQuery((prev) => (prev === urlQ ? prev : urlQ));
    };
    const id = window.setTimeout(syncFromUrl, 0);
    window.addEventListener("popstate", syncFromUrl);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("popstate", syncFromUrl);
    };
  }, [initialQuery]);

  const q = norm(useDeferredValue(query).trim());
  const shown = q
    ? players.filter((p) => [p.tag, p.name, p.faceitNickname ?? ""].some((f) => norm(f).includes(q)))
    : players;

  function update(value: string) {
    setQuery(value);
    // Linkul rămâne partajabil: /jucatori?q=… deschide aceeași căutare.
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set("q", value.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  return (
    <section className="ls-section">
      <div className="pl-dir-head">
        <h2 className="ls-title">Toți jucătorii</h2>
        <label className="pl-dir-search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => update(e.target.value)}
            placeholder="Caută jucător"
            aria-label="Caută după gamertag, nume sau FACEIT"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => update("")} aria-label="Șterge căutarea">
              <X size={16} aria-hidden />
            </button>
          )}
        </label>
        <span className="pp-count">
          {shown.length} {shown.length === 1 ? "jucător" : "jucători"}
        </span>
      </div>

      {shown.length === 0 ? (
        <p className="pp-empty">Niciun jucător pentru „{query.trim()}”.</p>
      ) : (
        <div className="pp-grid">
          {shown.map((p) => (
            <Link key={p.id} href={`/jucatori/${p.slug}`} className="pp-card">
              <span className="pp-face">
                <PlayerFace photo={p.avatarUrl} config={p.avatarConfig} />
              </span>
              <span className="pp-id">
                <b>{p.tag}</b>
                {p.name !== p.tag && <span>{p.name}</span>}
              </span>
              <span className="pp-stats">
                {p.faceitElo != null ? (
                  <span className="pp-elo">
                    {p.faceitLevel != null && <span className={`lvl-badge lvl-${p.faceitLevel}`}>LVL {p.faceitLevel}</span>}
                    <b>{p.faceitElo}</b>
                  </span>
                ) : !p.faceitNickname ? (
                  <span className="pp-muted">Fără FACEIT</span>
                ) : (
                  <span />
                )}
                {p.points > 0 && <span className="pp-pts"><b>{p.points}</b> puncte</span>}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
