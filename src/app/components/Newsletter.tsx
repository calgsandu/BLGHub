"use client";
import { useState } from "react";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <section className="ls-section">
      <div className="news-card">
        <img src="/art/mascot-owl.png" alt="" aria-hidden className="news-mascot" />
        <div>
          <h2 className="ls-title">Stai în priză</h2>
          <p className="ls-sub">Turnee și rezultate, săptămânal.</p>
        </div>
        <form
          className="news-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <input
            type="email"
            required
            placeholder="tu@example.md"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit">{sent ? "✓ Te-ai abonat" : "Abonează-mă"}</button>
        </form>
      </div>
    </section>
  );
}
