import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./site";
import { cdn, IMG_W } from "./img";

export const SITE_DESCRIPTION =
  "BLG Hub (blghub.md) organizează turnee esports în Moldova: CS2, EA FC 26, UFC și Clash Royale. Înscrie-te, joacă și urmărește meciurile live.";

/**
 * Metadata pentru un URL public: canonical, descriere și previzualizare proprii.
 * Fără asta, orice pagină fără `openGraph` moștenea og:url-ul, titlul și
 * descrierea homepage-ului, iar Google vedea 20+ pagini cu aceeași descriere.
 */
export function pageMeta({
  title, description, path, image, type = "website", noindex = false,
}: {
  /** Fără „- BLG Hub”: îl adaugă `title.template` din layout. */
  title?: string;
  description: string;
  path: string;
  image?: string | null;
  type?: "website" | "article" | "profile";
  /** Pagină subțire (fără turnee/conținut): Google o refuză oricum și trage în jos restul site-ului. */
  noindex?: boolean;
}): Metadata {
  const full = title ? `${title} - ${SITE_NAME}` : SITE_NAME;
  // Un `openGraph` definit pe pagină anulează imaginea moștenită din
  // app/opengraph-image.tsx, deci fallback-ul se pune explicit.
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "ro_RO", url: path, title: full, description, images: [image ?? "/opengraph-image"] },
    twitter: { card: "summary_large_image", title: full, description, images: [image ?? "/twitter-image"] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Taie la ~155 de caractere pe o limită de cuvânt — cât afișează Google. */
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,.;:–—-]+$/, "")}…`;
}

// Nume + url pe lângă @id: validatorul Google nu leagă mereu @id-ul de graful din
// layout, iar un organizer/author fără nume e raportat ca eroare.
export const ORG_REF = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL };
export const abs = (path: string) => `${SITE_URL}${path}`;
/** Imagine pentru JSON-LD: fișierul local original pe URL absolut, nu un /_next/image relativ. */
export const ldImage = (url: string) => (url.startsWith("/") ? abs(url) : cdn(url, IMG_W.social));

/** Firimituri pentru Google: Acasă › secțiune › pagină. */
export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Acasă", path: "/" }, ...items].map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(it.path),
    })),
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const graph = Array.isArray(data) ? { "@context": "https://schema.org", "@graph": data } : { "@context": "https://schema.org", ...data };
  // `<` escapat: un nume de turneu cu „</script>” nu poate închide tag-ul.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />;
}
