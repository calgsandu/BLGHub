import Link from "next/link";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta({
  title: "Politica de confidențialitate",
  path: "/confidentialitate",
  description: "Cum colectează și protejează BLG Hub datele tale personale, conform GDPR și Legii nr. 133/2011 a Republicii Moldova.",
});

export default function PrivacyPage() {
  return (
    <>
      <section className="page-hero">
        <h1>Politica de <span className="accent">confidențialitate</span></h1>
      </section>

      <div className="ls-wrap">
        <article className="legal-prose">
          <p className="legal-updated">Ultima actualizare: 2 iulie 2026</p>

          <p>
            Această politică explică ce date personale colectează BLG Hub („noi”),
            de ce le colectăm și ce drepturi ai. Prelucrăm datele conform Regulamentului (UE)
            2016/679 (GDPR) și Legii nr. 133/2011 privind protecția datelor cu caracter personal
            a Republicii Moldova.
          </p>

          <h2>1. Cine prelucrează datele</h2>
          <p>
            BLG Hub, Chișinău, Republica Moldova.<br />
            Email: <a href="mailto:hello@blghub.md">hello@blghub.md</a>
          </p>

          <h2>2. Ce date colectăm</h2>
          <h3>Cont de utilizator</h3>
          <ul>
            <li>Adresa de email și parola (stocată criptat) — la crearea contului.</li>
            <li>Nume și imagine de profil — dacă te conectezi cu Google, primite de la Google.</li>
            <li>Avatar și date de profil pe care le adaugi singur.</li>
          </ul>
          <h3>Înscrierea la turnee</h3>
          <ul>
            <li>Numele căpitanului / jucătorului, email de contact, telefon (opțional), Discord (opțional).</li>
            <li>Componența echipei: nickname-uri, conturi Steam și Discord ale membrilor.</li>
          </ul>
          <h3>Clasamente</h3>
          <ul>
            <li>
              Date publice din platforma FACEIT (nickname, ELO, statistici de joc), folosite pentru
              clasamentul jucătorilor din Moldova.
            </li>
          </ul>
          <h3>Contact</h3>
          <ul>
            <li>Numele, emailul și mesajul tău, dacă ne scrii la hello@blghub.md.</li>
          </ul>
          <p>
            Nu colectăm date prin instrumente de analiză sau publicitate și nu creăm profiluri
            automatizate.
          </p>

          <h2>3. Temeiul și scopul prelucrării</h2>
          <table>
            <thead>
              <tr><th>Scop</th><th>Temei legal</th></tr>
            </thead>
            <tbody>
              <tr><td>Crearea și administrarea contului</td><td>Executarea contractului (art. 6 alin. 1 lit. b GDPR)</td></tr>
              <tr><td>Organizarea turneelor și contactarea participanților</td><td>Executarea contractului</td></tr>
              <tr><td>Afișarea rezultatelor și a clasamentelor</td><td>Interes legitim — caracterul public al competițiilor</td></tr>
              <tr><td>Răspuns la mesajele tale</td><td>Interes legitim</td></tr>
              <tr><td>Securitatea platformei</td><td>Interes legitim</td></tr>
            </tbody>
          </table>

          <h2>4. Cui transmitem datele</h2>
          <p>Nu vindem datele tale. Le partajăm doar cu furnizorii tehnici care fac platforma să funcționeze:</p>
          <ul>
            <li><strong>Neon Inc.</strong> — baza de date și autentificarea (găzduire în UE/SUA, cu clauze contractuale standard).</li>
            <li><strong>Vercel Inc.</strong> — găzduirea aplicației.</li>
            <li><strong>Google LLC</strong> — doar dacă alegi autentificarea cu Google.</li>
          </ul>
          <p>
            Rezultatele turneelor (nickname, echipă, scor, poziție în clasament) sunt publice prin
            natura competiției.
          </p>

          <h2>5. Cât timp păstrăm datele</h2>
          <ul>
            <li>Datele contului — cât timp contul există; la ștergerea contului le eliminăm.</li>
            <li>Datele de înscriere — pe durata turneului plus 12 luni, pentru contestații și istoric.</li>
            <li>Rezultatele sportive publicate — pe termen nelimitat, ca arhivă a competițiilor.</li>
          </ul>

          <h2>6. Drepturile tale</h2>
          <p>Conform GDPR și Legii nr. 133/2011, ai dreptul la:</p>
          <ul>
            <li>acces la datele tale și o copie a lor;</li>
            <li>rectificarea datelor inexacte;</li>
            <li>ștergerea datelor („dreptul de a fi uitat”);</li>
            <li>restricționarea sau opoziția la prelucrare;</li>
            <li>portabilitatea datelor;</li>
            <li>retragerea consimțământului, când prelucrarea se bazează pe el.</li>
          </ul>
          <p>
            Scrie-ne la <a href="mailto:hello@blghub.md">hello@blghub.md</a> — răspundem în cel mult
            30 de zile. Ai și dreptul să depui o plângere la{" "}
            <a href="https://datepersonale.md" target="_blank" rel="noreferrer">
              Centrul Național pentru Protecția Datelor cu Caracter Personal (CNPDCP)
            </a>{" "}
            sau, dacă ești în UE, la autoritatea de supraveghere din țara ta.
          </p>

          <h2>7. Securitate</h2>
          <p>
            Folosim conexiuni criptate (HTTPS), parole stocate criptat și acces restricționat la
            baza de date. Niciun sistem nu e infailibil — dacă apare un incident de securitate care
            îți afectează datele, te anunțăm conform legii.
          </p>

          <h2>8. Minori</h2>
          <p>
            Platforma se adresează persoanelor de cel puțin 14 ani. Participanții sub 18 ani au
            nevoie de acordul unui părinte sau tutore pentru turneele cu premii.
          </p>

          <h2>9. Modificări</h2>
          <p>
            Putem actualiza această politică; versiunea curentă e mereu pe această pagină, cu data
            actualizării sus. Vezi și <Link href="/cookies">Politica de cookie-uri</Link> și{" "}
            <Link href="/termeni">Termenii și condițiile</Link>.
          </p>
        </article>
      </div>
    </>
  );
}
