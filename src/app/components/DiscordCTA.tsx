import { DISCORD_INVITE } from "../lib/discord";

const PERKS = [
  "Găsești coechipieri pentru turnee și LFG.",
  "Afli primul anunțurile de turnee și rezultatele live.",
  "Vorbești direct cu staff-ul și jucătorii BLG Hub.",
];

function DiscordMark() {
  return (
    <svg className="dc-mark" viewBox="0 0 24 18" aria-hidden="true" fill="currentColor">
      <path d="M20.32 1.51A19.8 19.8 0 0 0 15.4 0c-.21.38-.46.9-.63 1.3a18.3 18.3 0 0 0-5.52 0C9.08.9 8.82.38 8.6 0a19.7 19.7 0 0 0-4.92 1.51C.56 6.16-.29 10.69.13 15.15a19.9 19.9 0 0 0 6.04 3.06c.49-.66.92-1.37 1.3-2.11-.71-.27-1.4-.6-2.04-.99.17-.13.34-.26.5-.4a14.2 14.2 0 0 0 12.14 0c.16.14.33.27.5.4-.65.39-1.34.72-2.05.99.38.74.81 1.45 1.3 2.11a19.8 19.8 0 0 0 6.05-3.06c.5-5.18-.85-9.67-3.55-13.64ZM8.02 12.4c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43s2.17 1.1 2.15 2.43c0 1.33-.95 2.42-2.15 2.42Zm7.96 0c-1.18 0-2.15-1.09-2.15-2.42 0-1.34.95-2.43 2.15-2.43s2.17 1.1 2.15 2.43c0 1.33-.94 2.42-2.15 2.42Z" />
    </svg>
  );
}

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
          <DiscordMark />
          Intră pe Discord →
        </a>
      </div>
    </section>
  );
}
