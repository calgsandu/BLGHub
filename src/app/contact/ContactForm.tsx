"use client";
import { useState } from "react";

const TOPICS = ["Înscriere turneu", "Parteneriat / Sponsor", "Streaming & casting", "Suport jucător", "Altele"];

export function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      className="form-card"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      {sent && (
        <div className="form-msg-ok">
          ✓ Mesajul a fost trimis. Îți răspundem pe email în maxim 24h.
        </div>
      )}
      <div className="form-grid-2">
        <div className="form-row">
          <label htmlFor="name">Nume</label>
          <input id="name" name="name" type="text" required placeholder="Andrei Popescu" />
        </div>
        <div className="form-row">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="tu@example.md" />
        </div>
      </div>
      <div className="form-row">
        <label htmlFor="topic">Subiect</label>
        <select id="topic" name="topic" required defaultValue="">
          <option value="" disabled>Alege un subiect</option>
          {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label htmlFor="message">Mesaj</label>
        <textarea id="message" name="message" required placeholder="Spune-ne ce te interesează…" />
      </div>
      <button type="submit" className="btn-primary" style={{ width: "100%", justifyContent: "center" }}>
        {sent ? "✓ Trimis" : "Trimite mesajul →"}
      </button>
    </form>
  );
}
