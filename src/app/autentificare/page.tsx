import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../lib/auth/session";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata = { title: "Autentificare", robots: { index: false } };

export default async function AutentificarePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; faceit?: string }>;
}) {
  const { tab = "login", faceit } = await searchParams;
  // Cine e deja logat n-are ce căuta pe formularul de login — ajunge aici din
  // navbar cât timp sesiunea nu e încă știută, sau din istoric/bookmark.
  if (await getCurrentUser()) redirect("/cont");
  const isSignup = tab === "signup";
  const isForgot = tab === "forgot";

  return (
    <>
      <section className="page-hero" style={{ paddingBottom: 20 }}>
        <h1>
          {isSignup
            ? <>Cont <span className="accent">nou</span></>
            : isForgot
              ? <>Recuperează <span className="accent">accesul</span></>
              : <>Bine ai <span className="accent">revenit</span></>}
        </h1>
      </section>

      <div className="ls-wrap">
        <section className="ls-section">
          <div style={{ display: "flex", gap: 8, marginBottom: 24, justifyContent: "center" }}>
            <Link
              href="/autentificare?tab=login"
              className="nav-pill"
              data-active={!isSignup && !isForgot}
            >
              Intră în cont
            </Link>
            <Link
              href="/autentificare?tab=signup"
              className="nav-pill"
              data-active={isSignup}
            >
              Cont nou
            </Link>
          </div>

          {isSignup ? <SignupForm /> : isForgot ? <ForgotPasswordForm /> : <LoginForm />}

          {faceit === "sesiune" && (
            <p className="auth-google-err">
              Sesiunea BLG nu a fost găsită după revenirea din FACEIT. Intră din nou în cont,
              apoi conectează FACEIT din pagina Contul meu.
            </p>
          )}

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
