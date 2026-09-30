import Link from "next/link";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta({
  title: "Politica de cookie-uri",
  path: "/cookies",
  description: "Ce cookie-uri folosește BLG Hub și de ce.",
});

export default function CookiesPage() {
  return (
    <>
      <section className="page-hero">
        <h1>Politica de <span className="accent">cookie-uri</span></h1>
      </section>

      <div className="ls-wrap">
        <article className="legal-prose">
          <p className="legal-updated">Ultima actualizare: 2 iulie 2026</p>

          <p>
            Cookie-urile sunt fișiere mici stocate în browserul tău. BLG Hub folosește{" "}
            <strong>doar cookie-uri strict necesare</strong> — fără cookie-uri de analiză, publicitate
            sau tracking. De aceea nu îți cerem consimțământ pentru ele: sunt indispensabile
            funcționării platformei (art. 5 alin. 3 Directiva ePrivacy).
          </p>

          <h2>Cookie-uri folosite</h2>
          <table>
            <thead>
              <tr><th>Cookie</th><th>Scop</th><th>Durată</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Sesiune de autentificare (Neon Auth)</td>
                <td>Te ține conectat la cont și protejează sesiunea.</td>
                <td>Sesiune / până la deconectare</td>
              </tr>
              <tr>
                <td><code>blg-cookie-consent</code> (localStorage)</td>
                <td>Reține că ai văzut bannerul de informare.</td>
                <td>Permanent, până ștergi datele site-ului</td>
              </tr>
            </tbody>
          </table>

          <h2>Conținut extern</h2>
          <p>
            Streamurile live sunt încărcate prin <strong>youtube-nocookie.com</strong>, varianta cu
            confidențialitate sporită a YouTube, care nu setează cookie-uri de tracking înainte să
            apeși play. După pornirea unui video se aplică{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
              politica de confidențialitate Google
            </a>.
          </p>

          <h2>Cum le controlezi</h2>
          <p>
            Poți șterge sau bloca cookie-urile din setările browserului. Fără cookie-ul de sesiune
            nu te vei putea conecta la cont; restul site-ului funcționează normal.
          </p>

          <p>
            Detalii despre datele personale: <Link href="/confidentialitate">Politica de confidențialitate</Link>.
          </p>
        </article>
      </div>
    </>
  );
}
