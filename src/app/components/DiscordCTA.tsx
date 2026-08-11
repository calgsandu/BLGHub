import { DISCORD_INVITE } from "../lib/discord";
import { DiscordMark } from "./BrandMarks";

const PERKS = [
  "Găsești coechipieri pentru turnee și LFG.",
  "Afli primul anunțurile de turnee și rezultatele live.",
  "Vorbești direct cu staff-ul și jucătorii BLG Hub.",
];

export function DiscordCTA() {
  if (!DISCORD_INVITE) return null;

  return (
    <section className="ls-section">
      <div className="ls-head">
        <div>
          <h2 className="ls-title">Intră în comunitatea BLG Hub</h2>
          <p className="ls-sub">
            Aici se întâmplă totul între turnee: coechipieri, anunțuri și hype.
          </p>
        </div>
      </div>
      <div className="dc-card">
        <ul className="dc-perks">
          {PERKS.map((perk) => (
            <li key={perk}>
              <span className="dc-tick" aria-hidden="true" />
              {perk}
            </li>
          ))}
        </ul>
        <a
          className="dc-join"
          href={DISCORD_INVITE}
          target="_blank"
          rel="noreferrer"
        >
          <DiscordMark className="dc-mark" />
          Intră pe Discord →
        </a>
      </div>
    </section>
  );
}
