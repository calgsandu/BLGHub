import Link from "next/link";
import { ContactForm } from "./ContactForm";
import { DISCORD_INVITE } from "../lib/social";
import { PosterHero, PosterFeature, pageArt } from "../components/PosterHero";
import { abs, breadcrumbs, JsonLd, pageMeta } from "../lib/seo";
import { SITE_NAME, SITE_URL } from "../lib/site";

export const metadata = pageMeta({
  title: "Contact & Parteneriate Esports Moldova",
  path: "/contact",
  description:
    "Scrie echipei BLG Hub din Chișinău pentru parteneriate, sponsorizări de turnee esports în Moldova, presă sau suport pentru jucători. Răspundem în maxim 24 de ore.",
});

const TOPICS: { h: string; p: React.ReactNode }[] = [
  {
    h: "Parteneriate și sponsorizări",
    p: "Branduri, cluburi de gaming și organizații care vor să susțină un turneu BLG Hub, să ofere premii sau să fie prezente la LAN-urile din Chișinău.",
  },
  {
    h: "Turnee și înscrieri",
    p: <>Întrebări despre un turneu, taxa de intrare, regulament sau o problemă cu înscrierea. Detaliile fiecărui turneu sunt pe pagina lui, din <Link href="/turnee">Turnee</Link>; pentru un răspuns rapid, scrie-ne pe Discord.</>,
  },
  {
    h: "Jucători și echipe",
    p: <>Corectări de rezultate, probleme cu profilul de jucător, cu echipa sau cu legarea contului FACEIT. Profilurile publice sunt pe pagina <Link href="/jucatori">Jucători</Link>.</>,
  },
  {
    h: "Presă și creatori de conținut",
    p: <>Interviuri, materiale despre turnee și colaborări pe Twitch, YouTube, Instagram sau TikTok. Cine suntem și de când organizăm turnee găsești pe pagina <Link href="/despre">Despre</Link>.</>,
  },
];

export default function ContactPage() {
  return (
    <>
    <JsonLd
      data={[
        {
          "@type": "ContactPage",
          "@id": abs("/contact#page"),
          url: abs("/contact"),
          name: `Contact ${SITE_NAME}`,
          inLanguage: "ro-MD",
          isPartOf: { "@id": `${SITE_URL}/#website` },
          mainEntity: { "@id": `${SITE_URL}/#organization` },
        },
        breadcrumbs([{ name: "Contact", path: "/contact" }]),
      ]}
    />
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

    <div className="ls-wrap">
      <section className="ls-section">
        <div className="ls-head">
          <h2 className="ls-title">Pentru ce ne poți scrie</h2>
        </div>
        <div className="post-body">
          {TOPICS.map((t) => (
            <div key={t.h}>
              <h3>{t.h}</h3>
              <p>{t.p}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
    </>
  );
}
