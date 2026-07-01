import Link from "next/link";

export default function NotFound() {
  return (
    <section className="nf-wrap">
      <img src="/art/mascot-owl.png" alt="" aria-hidden className="nf-mascot" />
      <p className="nf-code mono">ERR_404 // SIGNAL_LOST</p>
      <h1 className="nf-title">Pagina nu există</h1>
      <p className="nf-sub">Canalul e gol. Înapoi la meniul principal.</p>
      <div className="nf-ctas">
        <Link href="/" className="btn-primary">Acasă<span className="arrow">→</span></Link>
        <Link href="/turnee" className="btn-ghost">Vezi turneele</Link>
      </div>
    </section>
  );
}
