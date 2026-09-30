import { ContactForm } from "./ContactForm";
import { DISCORD_INVITE } from "../lib/social";
import { PosterHero, PosterFeature, pageArt } from "../components/PosterHero";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta({
  title: "Contact",
  path: "/contact",
  description: "Scrie-ne pentru parteneriate, sponsorizări sau întrebări despre turneele BLG Hub. Răspundem în maxim 24 de ore.",
});

export default function ContactPage() {
  return (
    <PosterHero art={pageArt("contact")} title="Contact">
      <PosterFeature
        context="Răspundem în maxim 24h."
        headline="Hai la vorbă"
        media={<ContactForm />}
      >
        <dl className="ph-contacts">
          <div>
            <dt>Email</dt>
            <dd><a href="mailto:hello@blghub.md">hello@blghub.md</a></dd>
          </div>
          <div>
            <dt>Discord</dt>
            <dd><a href={DISCORD_INVITE} target="_blank" rel="noreferrer">Serverul BLG Hub</a></dd>
          </div>
          <div>
            <dt>Locație</dt>
            <dd>Chișinău, Republica Moldova</dd>
          </div>
          <div>
            <dt>Program</dt>
            <dd>Luni-Vineri, 10:00-20:00</dd>
          </div>
        </dl>
      </PosterFeature>
    </PosterHero>
  );
}
