import Link from "next/link";
import { pageMeta } from "../lib/seo";

export const metadata = pageMeta({
  title: "Termeni și condiții",
  path: "/termeni",
  description: "Regulile de utilizare a platformei BLG Hub și de participare la turnee.",
});

export default function TermsPage() {
  return (
    <>
      <section className="page-hero">
        <h1>Termeni <span className="accent">& condiții</span></h1>
      </section>

      <div className="ls-wrap">
        <article className="legal-prose">
          <p className="legal-updated">Ultima actualizare: 2 iulie 2026</p>

          <p>
            Acești termeni reglementează utilizarea platformei blghub.md, operată de BLG Hub,
            Chișinău, Republica Moldova („BLG Hub”, „noi”). Prin crearea unui cont sau înscrierea la un
            turneu, accepți acești termeni.
          </p>

          <h2>1. Contul de utilizator</h2>
          <ul>
            <li>Trebuie să ai cel puțin 14 ani pentru a-ți crea cont.</li>
            <li>Ești responsabil de confidențialitatea datelor de conectare și de activitatea din contul tău.</li>
            <li>Informațiile furnizate la înscriere trebuie să fie reale și actuale.</li>
            <li>Putem suspenda sau șterge conturi care încalcă acești termeni.</li>
          </ul>

          <h2>2. Participarea la turnee</h2>
          <ul>
            <li>Fiecare turneu are propriul regulament (format, program, premii), afișat pe pagina turneului. Regulamentul turneului completează acești termeni.</li>
            <li>Înscrierea devine valabilă doar după aprobarea de către organizatori.</li>
            <li>Participanții sub 18 ani au nevoie de acordul unui părinte sau tutore pentru turneele cu premii.</li>
            <li>Trișatul (cheat-uri, smurfing, match-fixing, abuz de bug-uri) duce la descalificare și posibila interzicere permanentă.</li>
            <li>Deciziile arbitrilor și ale organizatorilor sunt finale. Contestațiile se trimit la hello@blghub.md în cel mult 48 de ore de la meci.</li>
          </ul>

          <h2>3. Premii</h2>
          <ul>
            <li>Premiile sunt cele anunțate pe pagina fiecărui turneu.</li>
            <li>Plata premiilor se face în cel mult 30 de zile de la finalul turneului, după verificarea identității câștigătorilor.</li>
            <li>Eventualele impozite aferente premiilor revin câștigătorilor, conform legislației Republicii Moldova.</li>
          </ul>

          <h2>4. Conduită</h2>
          <p>
            Nu sunt tolerate: limbaj discriminatoriu sau instigator la ură, hărțuire, amenințări,
            spam, uzurparea identității altei persoane sau orice activitate ilegală. Încălcările duc
            la avertisment, descalificare sau interzicerea accesului, în funcție de gravitate.
          </p>

          <h2>5. Conținut și proprietate intelectuală</h2>
          <ul>
            <li>Marca, logo-ul și conținutul BLG Hub ne aparțin; nu le poți folosi comercial fără acordul nostru scris.</li>
            <li>Prin participare, ne acorzi dreptul de a difuza și publica meciurile, rezultatele, nickname-ul și imaginile din cadrul evenimentelor (stream, recap, social media).</li>
            <li>Numele jocurilor și materialele aferente aparțin editorilor respectivi (Valve, EA etc.).</li>
          </ul>

          <h2>6. Limitarea răspunderii</h2>
          <p>
            Platforma e oferită „ca atare”. Nu răspundem pentru întreruperi tehnice, probleme ale
            platformelor terțe (Steam, FACEIT, Discord, YouTube) sau pierderi indirecte. Răspunderea
            noastră totală e limitată la valoarea premiului aferent turneului în cauză.
          </p>

          <h2>7. Legea aplicabilă</h2>
          <p>
            Acești termeni sunt guvernați de legislația Republicii Moldova. Litigiile se soluționează
            pe cale amiabilă, iar în lipsa unui acord, de instanțele competente din Chișinău.
            Consumatorii din UE își păstrează drepturile conferite de legislația statului lor de reședință.
          </p>

          <h2>8. Modificări</h2>
          <p>
            Putem actualiza termenii; versiunea curentă e publicată pe această pagină. Continuarea
            utilizării platformei după modificare înseamnă acceptarea noilor termeni. Vezi și{" "}
            <Link href="/confidentialitate">Politica de confidențialitate</Link> și{" "}
            <Link href="/cookies">Politica de cookie-uri</Link>.
          </p>

          <h2>9. Contact</h2>
          <p>
            BLG Hub, Chișinău, Republica Moldova.{" "}
            <a href="mailto:hello@blghub.md">hello@blghub.md</a>
          </p>
        </article>
      </div>
    </>
  );
}
