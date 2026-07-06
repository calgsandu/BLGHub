"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";

const KEY = "blg-cookie-consent";

let listeners: (() => void)[] = [];
const subscribe = (l: () => void) => {
  listeners.push(l);
  return () => { listeners = listeners.filter((x) => x !== l); };
};
const getSnapshot = () => !localStorage.getItem(KEY);
const getServerSnapshot = () => false;

export function CookieBanner() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!visible) return null;

  const accept = () => {
    localStorage.setItem(KEY, JSON.stringify({ accepted: true, at: new Date().toISOString() }));
    listeners.forEach((l) => l());
  };

  return (
    <div className="cookie-banner" role="dialog" aria-label="Informare cookie-uri">
      <p>
        Folosim doar cookie-uri strict necesare (sesiune de autentificare). Fără tracking, fără
        publicitate. <Link href="/cookies">Detalii</Link>
      </p>
      <button type="button" className="btn-primary" onClick={accept}>
        Am înțeles
      </button>
    </div>
  );
}
