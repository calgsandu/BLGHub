import Link from "next/link";
import { POSTS } from "../lib/data";
import { gameArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { ArcadeEmpty } from "../components/ArcadeEmpty";

export const dynamic = "force-dynamic";

export const metadata = { title: "Blog & Recap-uri - BLG Hub" };

export default async function BlogPage() {
  const GAMES = await getGamesMap();
  return (
    <>
      <section className="page-hero">
        <h1>Recap-uri <span className="accent">& Știri</span></h1>
        <p>Recap-uri de la turneele BLG Hub.</p>
      </section>

      <div className="ls-wrap">
        {!POSTS.length && (
          <ArcadeEmpty
            title="Niciun recap încă"
            message="Primul recap apare după primul turneu. Până atunci, un pong."
            cta={{ href: "/turnee", label: "Vezi turneele" }}
          />
        )}
        <section className="ls-section">
          <div className="blog-grid">
            {POSTS.map((p) => {
              const g = GAMES[p.gameId];
              return (
                <Link href={`/blog/${p.slug}`} key={p.id} className="blog-card">
                  <div className="blog-img" style={{ backgroundImage: gameArt(g, "banner") }}>
                    <span className="blog-tag">{p.tag}</span>
                  </div>
                  <div className="blog-body">
                    <div className="blog-meta">{p.date} · {p.read} · {g?.short ?? p.gameId}</div>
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
