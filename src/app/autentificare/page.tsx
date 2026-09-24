import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../lib/auth/session";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { safeNext } from "../lib/auth/next";
import { getTournamentDetail } from "../lib/db/queries/tournaments";

export const metadata = { title: "Autentificare", robots: { index: false } };

export default async function AutentificarePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; faceit?: string; redirect?: string }>;
}) {
  const { tab = "login", faceit, redirect: rawNext } = await searchParams;
  const next = safeNext(rawNext);
  // Cine e deja logat n-are ce căuta pe formularul de login — ajunge aici din
  // navbar cât timp sesiunea nu e încă știută, sau din istoric/bookmark.
  if (await getCurrentUser()) redirect(next);
  const isSignup = tab === "signup";
  const isForgot = tab === "forgot";
  // Venit de la „Înscrie-te”: spunem la ce turneu se întoarce după login.
  const enrollSlug = /^\/turnee\/([^/]+)\/inscriere/.exec(next)?.[1];
  const enrollFor = enrollSlug ? await getTournamentDetail(enrollSlug) : null;
  const keep = next !== "/cont" ? `&redirect=${encodeURIComponent(next)}` : "";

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
              href={`/autentificare?tab=login${keep}`}
              className="nav-pill"
              data-active={!isSignup && !isForgot}
            >
              Intră în cont
            </Link>
            <Link
              href={`/autentificare?tab=signup${keep}`}
              className="nav-pill"
              data-active={isSignup}
            >
              Cont nou
            </Link>
          </div>

          {enrollFor && !isForgot && (
            <p className="auth-context">
              {isSignup ? "Fă-ți cont" : "Intră în cont"} ca să te înscrii la <b>{enrollFor.name}</b>.
            </p>
          )}

          {isSignup ? <SignupForm next={next} /> : isForgot ? <ForgotPasswordForm /> : <LoginForm next={next} />}

          {faceit === "sesiune" && (
            <p className="auth-google-err">
              Sesiunea BLG nu a fost găsită după revenirea din FACEIT. Intră din nou în cont,
              apoi conectează FACEIT din pagina Contul meu.
            </p>
          )}

          {isSignup && (
            <p style={{ textAlign: "center", marginTop: 24, color: "var(--fg-3)" }}>
              Ai deja cont?{" "}
              <Link href={`/autentificare?tab=login${keep}`} style={{ color: "var(--blg-purple-300)" }}>
                Intră →
              </Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
