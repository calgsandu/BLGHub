import Link from "next/link";

export const metadata = {
  title: "Pagina nu există (404)",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="nf-wrap">
      <img src="/art/invader.svg" alt="" aria-hidden className="nf-mascot" />
      <h1 className="nf-title">Pagina nu există</h1>
      <p className="nf-sub">Canalul e gol. Înapoi la meniul principal.</p>
      <div className="nf-ctas">
        <Link href="/" className="btn-primary">Acasă<span className="arrow">→</span></Link>
        <Link href="/turnee" className="btn-ghost">Vezi turneele</Link>
      </div>
    </section>
  );
}
