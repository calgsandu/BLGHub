import Link from "next/link";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getPosts } from "../lib/db/queries/posts";
import { ArcadeEmpty } from "../components/ArcadeEmpty";

export const dynamic = "force-dynamic";

export const metadata = { title: "Blog & Recap-uri - BLG Hub" };

export default async function BlogPage() {
  const [GAMES, posts] = await Promise.all([getGamesMap(), getPosts()]);
  return (
    <>
      <section className="page-hero">
        <h1>Recap-uri <span className="accent">& Știri</span></h1>
        <p>Recap-uri de la turneele BLG Hub.</p>
      </section>

      <div className="ls-wrap">
        {!posts.length && (
          <ArcadeEmpty
            title="Niciun recap încă"
            message="Primul recap apare după primul turneu. Până atunci, un pong."
            cta={{ href: "/turnee", label: "Vezi turneele" }}
          />
        )}
        <section className="ls-section">
          <div className="blog-grid">
            {posts.map((p) => {
              const g = p.gameSlug ? GAMES[p.gameSlug] : undefined;
              const bg = p.imageUrl ? `url(${p.imageUrl})` : gameArt(g, "banner");
              return (
                <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
                  <div className="blog-img" style={{ backgroundImage: bg }}>
                    <span className="blog-tag">{p.tag}</span>
                  </div>
                  <div className="blog-body">
                    <div className="blog-meta">{[p.date, p.read, g?.short ?? p.gameSlug].filter(Boolean).join(" · ")}</div>
                    <h3 className="blog-title">{p.title}</h3>
                    <p className="blog-excerpt">{p.excerpt}</p>
                    <span className="blog-read">Citește recap-ul →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
