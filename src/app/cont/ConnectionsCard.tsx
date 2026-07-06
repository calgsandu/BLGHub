"use client";
import { Unlink } from "lucide-react";
import { authClient } from "../lib/auth/client";
import { unlinkDiscord } from "./actions";
import { FaceitCard } from "./FaceitCard";

type Props = {
  discordUsername: string | null;
  faceit: { nickname: string; elo: number | null; level: number | null } | null;
};

export function ConnectionsCard({ discordUsername, faceit }: Props) {
  function connectDiscord() {
    authClient.linkSocial({ provider: "discord", callbackURL: "/cont?linked=discord" });
  }

  return (
    <section className="acc-card">
      <div className="acc-card-head">
        <h2 className="acc-card-title">Conturi conectate</h2>
      </div>
      <p className="acc-sub" style={{ marginBottom: 12 }}>
        Conturile legate îți verifică automat datele la înscrierea în turnee.
      </p>

      <div className="acc-conn-row" data-unlinked={!discordUsername || undefined}>
        <div className="acc-conn-info">
          <span className="acc-conn-provider">Discord</span>
          {discordUsername ? (
            <span className="acc-conn-value">{discordUsername}</span>
          ) : (
            <span className="acc-sub">Neconectat</span>
          )}
        </div>
        <div className="acc-conn-actions">
          {discordUsername ? (
            <form action={unlinkDiscord}>
              <button type="submit" className="acc-btn-ghost acc-btn-sm">
                <Unlink size={14} aria-hidden /> Dezleagă
              </button>
            </form>
          ) : (
            <button type="button" className="acc-btn acc-btn-sm" onClick={connectDiscord}>
              Conectează Discord →
            </button>
          )}
        </div>
      </div>

      <FaceitCard linked={faceit} />
    </section>
  );
}
