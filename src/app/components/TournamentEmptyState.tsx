import { ArcadeEmpty } from "./ArcadeEmpty";
import { DISCORD_INVITE } from "../lib/social";

// Shared "no open registrations" state — identical on home and /turnee.
export function TournamentEmptyState() {
  return (
    <ArcadeEmpty
      title="Niciun turneu deschis"
      message="Următorul turneu se anunță pe Discord. Până atunci, un pong rapid."
      cta={{ href: DISCORD_INVITE, label: "Anunță-mă pe Discord", external: true }}
    />
  );
}
