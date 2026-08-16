import Link from "next/link";
import { ResetPasswordForm } from "../ResetPasswordForm";

export const metadata = { title: "Resetare parolă", robots: { index: false } };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  return (
    <main className="email-status-page">
      <section className="email-status-card">
        <h1>Setează o parolă nouă</h1>
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="form-msg-err">
            Linkul de resetare este invalid. <Link href="/autentificare?tab=forgot">Cere unul nou.</Link>
          </div>
        )}
      </section>
    </main>
  );
}
