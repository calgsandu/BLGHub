import { requireUser } from "../lib/auth/session";

export default async function ContLayout({ children }: { children: React.ReactNode }) {
  await requireUser(); // redirect → /autentificare dacă nu e logat
  return <>{children}</>;
}
