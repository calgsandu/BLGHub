"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { AdminNav } from "./AdminNav";

/** Sidebar desktop + drawer off-canvas pe mobil, cu hamburger în bara de sus. */
export function AdminSidebar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <div className="adm-mobilebar">
        <Link href="/admin" className="adm-brand">
          <span className="adm-dot" />
          <span>BLG Admin</span>
        </Link>
        <button
          type="button"
          className="adm-burger"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Închide meniul" : "Deschide meniul"}
          aria-expanded={open}
        >
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </div>

      {open && <div className="adm-backdrop" onClick={() => setOpen(false)} aria-hidden />}

      {/* orice click pe un link din drawer îl închide */}
      <aside className={`adm-sidebar${open ? " is-open" : ""}`} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
        <div className="adm-brand-block">
          <Link href="/admin" className="adm-brand">
            <span className="adm-dot" />
            <span>BLG Admin</span>
          </Link>
        </div>
        <nav>
          <AdminNav />
        </nav>
        <div className="adm-sidebar-foot">
          <Link href="/" className="adm-home-link">Înapoi la Home</Link>
        </div>
      </aside>
    </>
  );
}
