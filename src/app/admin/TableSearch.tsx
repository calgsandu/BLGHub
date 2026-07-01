"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Client-side instant filter over a server-rendered table.
 * Matches against the visible text of each <tbody> row; non-matching rows hide.
 * Progressive: the table renders fully on the server; this only narrows it.
 */
export function TableSearch({
  targetId,
  placeholder = "Caută…",
}: {
  targetId: string;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [shown, setShown] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const table = document.getElementById(targetId);
    if (!table) return;
    const rows = Array.from(table.querySelectorAll<HTMLTableRowElement>("tbody tr"));
    const needle = q.trim().toLowerCase();
    let visible = 0;
    for (const row of rows) {
      const match = needle === "" || (row.textContent ?? "").toLowerCase().includes(needle);
      row.style.display = match ? "" : "none";
      if (match) visible++;
    }
    requestAnimationFrame(() => setShown(needle === "" ? null : visible));
  }, [q, targetId]);

  // "/" focuses the search box, like most admin tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="adm-search">
      <svg className="adm-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" />
      </svg>
      <input
        ref={inputRef}
        className="adm-input adm-input-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {shown !== null && <span className="adm-search-count">{shown} rezultate</span>}
    </div>
  );
}
