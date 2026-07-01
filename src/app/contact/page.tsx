import { ContactForm } from "./ContactForm";
import { MdFlag } from "../components/Icons";

export const metadata = { title: "Contact - BLG Hub" };

export default function ContactPage() {
  return (
    <>
      <section className="page-hero">
        <h1>Hai <span className="accent">la vorbă</span></h1>
        <p>Răspundem în maxim 24h.</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div className="contact-grid">
            <div>
              <h2 className="ls-title" style={{ marginBottom: 24 }}>Cum ne găsești</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div>
                  <div className="tag" style={{ color: "var(--fg-4)", marginBottom: 6 }}>Email</div>
                  <a href="mailto:hello@blghub.md" style={{ fontSize: 18, color: "var(--blg-purple-300)" }}>hello@blghub.md</a>
                </div>
                <div>
                  <div className="tag" style={{ color: "var(--fg-4)", marginBottom: 6 }}>Discord</div>
                  <a href="#" style={{ fontSize: 18, color: "var(--blg-purple-300)" }}>discord.gg/blghub</a>
                </div>
                <div>
                  <div className="tag" style={{ color: "var(--fg-4)", marginBottom: 6 }}>Locație</div>
                  <div style={{ fontSize: 16, display: "inline-flex", alignItems: "center", gap: 7 }}>Chișinău, Republica Moldova <MdFlag size={14} /></div>
                </div>
                <div>
                  <div className="tag" style={{ color: "var(--fg-4)", marginBottom: 6 }}>Program</div>
                  <div style={{ fontSize: 16 }}>Luni - Vineri · 10:00-20:00</div>
                </div>
              </div>
            </div>
            <ContactForm />
          </div>
        </section>
      </div>
    </>
  );
}
