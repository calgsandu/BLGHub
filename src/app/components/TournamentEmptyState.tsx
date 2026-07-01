import { ArcadeEmpty } from "./ArcadeEmpty";

const DISCORD = "https://discord.gg/bDWcyB7h6";

// Shared "no open registrations" state — identical on home and /turnee.
export function TournamentEmptyState() {
  return (
    <ArcadeEmpty
      title="Niciun turneu deschis"
      message="Următorul turneu se anunță pe Discord. Până atunci, un pong rapid."
      cta={{ href: DISCORD, label: "Anunță-mă pe Discord", external: true }}
    />
  );
}
