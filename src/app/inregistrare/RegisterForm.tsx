"use client";
import { useState } from "react";
import type { TournamentView } from "../lib/db/queries/tournaments";

export function RegisterForm({ tournaments }: { tournaments: TournamentView[] }) {
  const [sent, setSent] = useState(false);
  const [players, setPlayers] = useState(5);

  return (
    <form
      className="form-card"
      style={{ maxWidth: 720 }}
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      {sent && (
        <div className="form-msg-ok">
          ✓ Înscriere primită. Verifică emailul pentru confirmarea seedului și link-ul de Discord.
        </div>
      )}

      <div className="form-row">
        <label htmlFor="tn">Turneu</label>
        <select id="tn" required defaultValue="">
          <option value="" disabled>Alege turneul</option>
          {tournaments.map((t) => {
            const dateStr = t.startsAt
              ? t.startsAt.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
              : "—";
            return (
              <option key={t.id} value={t.id}>{t.name} · {dateStr}</option>
            );
          })}
        </select>
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <label htmlFor="team">Nume echipă</label>
          <input id="team" type="text" required placeholder="Nemesis MD" />
        </div>
        <div className="form-row">
          <label htmlFor="tag">Tag (3-5 litere)</label>
          <input id="tag" type="text" required maxLength={5} placeholder="NMSS" />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <label htmlFor="captain">Căpitan</label>
          <input id="captain" type="text" required placeholder="Andrei Popescu" />
        </div>
        <div className="form-row">
          <label htmlFor="email">Email contact</label>
          <input id="email" type="email" required placeholder="captain@example.md" />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-row">
          <label htmlFor="phone">Telefon</label>
          <input id="phone" type="tel" required placeholder="+373 …" />
        </div>
        <div className="form-row">
          <label htmlFor="discord">Discord</label>
          <input id="discord" type="text" required placeholder="@andreipops" />
        </div>
      </div>

      <div className="form-row">
        <label htmlFor="players">Număr jucători ({players})</label>
        <input
          id="players"
          type="range"
          min={1}
          max={10}
          value={players}
          onChange={(e) => setPlayers(Number(e.target.value))}
          style={{ accentColor: "var(--blg-purple-500)" }}
        />
      </div>

      <div className="form-row">
        <label htmlFor="roster">Roster (un nick / Steam ID pe rând)</label>
        <textarea id="roster" required placeholder={"player1\nplayer2\nplayer3"} />
      </div>

      <div className="form-row" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <input id="rules" type="checkbox" required style={{ width: 18, height: 18 }} />
        <label htmlFor="rules" style={{ letterSpacing: 0, textTransform: "none", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--fg-2)" }}>
          Am citit și accept regulamentul + codul de conduită BLG Hub.
        </label>
      </div>

      <button type="submit" className="btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>
        {sent ? "✓ Înscris" : "Trimite înscrierea →"}
      </button>
    </form>
  );
}
