import Link from "next/link";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { bgUrl } from "../lib/img";

export type PosterStat = { v: ReactNode; k: ReactNode; tone?: "prize" | "live" };

/**
 * Deschiderea fiecărei pagini interioare: arta secțiunii pe toată lățimea,
 * titlul paginii mic sus (h1, pentru SEO) cu filtrele alături, iar dedesubt
 * eroul paginii — un turneu, un jucător, un recap — sau conținut liber.
 */
export function PosterHero({
  art,
  title,
  titleAs = "h1",
  tools,
  children,
}: {
  art: string;
  title: ReactNode;
  /** Pe paginile de detaliu h1-ul e headline-ul eroului, deci titlul coboară la p. */
  titleAs?: "h1" | "p";
  tools?: ReactNode;
  children?: ReactNode;
}) {
  const Title = titleAs;
  // Arta e un fundal CSS, deci browserul o află abia după stylesheet; e elementul
  // LCP pe mobil, așa că o cerem din <head>.
  const src = art.match(/url\(["']?([^"')]+)/)?.[1];
  if (src) preload(src, { as: "image", fetchPriority: "high" });
  return (
    <header className="ph">
      <div className="ph-art" style={{ backgroundImage: art }} aria-hidden />
      <div className="ph-inner">
        <div className="ph-top">
          <Title className="ph-title">{title}</Title>
          {tools && <div className="ph-tools">{tools}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}

/** Headline-ul mare de pe poster: context, nume, 2–3 cifre, un CTA, imaginea în dreapta. */
export function PosterFeature({
  context,
  headline,
  headlineAs = "h2",
  href,
  stats,
  actions,
  media,
  children,
}: {
  context?: ReactNode;
  headline: ReactNode;
  headlineAs?: "h1" | "h2";
  href?: string;
  stats?: PosterStat[];
  actions?: ReactNode;
  media?: ReactNode;
  children?: ReactNode;
}) {
  const H = headlineAs;
  return (
    <div className={`ph-feature${media ? "" : " no-media"}`}>
      <div className="ph-body">
        {context && <p className="ph-context">{context}</p>}
        <H className="ph-headline">{href ? <Link href={href}>{headline}</Link> : headline}</H>
        {stats && stats.length > 0 && (
          <dl className="ph-stats">
            {stats.map((s, i) => (
              <div key={i} className={s.tone ? `is-${s.tone}` : undefined}>
                <dt>{s.k}</dt>
                <dd>{s.v}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
        {actions && <div className="ph-actions">{actions}</div>}
      </div>
      {media && <div className="ph-media">{media}</div>}
    </div>
  );
}

/** Cover-ul din dreapta posterului: `<img>` real cu `alt` pentru Google Images și cititoare. */
export function PosterMedia({ image, href, alt = "" }: { image: string; href?: string; alt?: string }) {
  const src = bgUrl(image);
  const el = src ? (
    <img className="ph-cover" src={src} alt={alt} decoding="async" />
  ) : (
    <span className="ph-cover" style={{ backgroundImage: image }} />
  );
  return href ? <Link href={href} tabIndex={-1} aria-hidden={!alt}>{el}</Link> : el;
}

export const pageArt = (name: string) => `url(/art/page-${name}.webp)`;
