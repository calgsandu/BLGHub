import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

export const metadata = { title: "Autentificare - BLG Hub" };

export default async function AutentificarePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "login" } = await searchParams;
  const isSignup = tab === "signup";

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>
          {isSignup
            ? <>Cont <span className="accent">nou</span></>
            : <>Bine ai <span className="accent">revenit</span></>}
        </h1>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div style={{ display: "flex", gap: 8, marginBottom: 24, justifyContent: "center" }}>
            <Link
              href="/autentificare?tab=login"
              className={`nav-pill${!isSignup ? " is-active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              Intră în cont
            </Link>
            <Link
              href="/autentificare?tab=signup"
              className={`nav-pill${isSignup ? " is-active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              Cont nou
            </Link>
          </div>

          {isSignup ? <SignupForm /> : <LoginForm />}

          {isSignup && (
            <p style={{ textAlign: "center", marginTop: 24, color: "var(--fg-3)" }}>
              Ai deja cont?{" "}
              <Link href="/autentificare?tab=login" style={{ color: "var(--blg-purple-300)" }}>
                Intră →
              </Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
