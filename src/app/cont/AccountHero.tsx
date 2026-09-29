import type { ReactNode } from "react";
import { getCurrentUser, isAdminUser } from "../lib/auth/session";
import { PosterHero, pageArt } from "../components/PosterHero";
import { AccountNav } from "./AccountNav";

/** Posterul comun al contului: arta vestiarului, tab-urile sus, eroul paginii dedesubt. */
export async function AccountHero({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const admin = user ? await isAdminUser(user) : false;
  return (
    <PosterHero art={pageArt("echipa")} title="Contul meu" titleAs="p" tools={<AccountNav admin={admin} />}>
      {children}
    </PosterHero>
  );
}

/** Titlul unei sub-pagini de cont (Echipe, Avatar, Setări) cu acțiunile ei. */
export function AccountTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="ac-title">
      <h1 className="ph-headline">{title}</h1>
      {children && <div className="ph-actions">{children}</div>}
    </div>
  );
}
