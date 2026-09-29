import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DiscordMark, FaceitMark } from "../components/BrandMarks";
import { DISCORD_INVITE } from "../lib/social";
import { levelProgress } from "../lib/faceit/levels";

type Faceit = { nickname: string; elo: number | null; level: number | null } | null;

/**
 * FACEIT + Discord, eroul paginii de cont: nivelul, ELO-ul și cât mai e până la
 * nivelul următor, apoi Discord-ul. Neconectat = un singur buton care pornește OAuth.
 */
export function LinkedAccounts({ faceit, discord }: { faceit: Faceit; discord: string | null }) {
  const progress = faceit?.elo != null ? levelProgress(faceit.elo) : null;
  const level = faceit?.level ?? progress?.level ?? null;

  return (
    <div className="la">
      <section className="la-card la-faceit" data-linked={Boolean(faceit) || undefined} aria-label="Contul FACEIT">
        <header className="la-head">
          <span className="la-brand"><FaceitMark /> FACEIT</span>
          {faceit && (
            <a
              href={`https://www.faceit.com/en/players/${encodeURIComponent(faceit.nickname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="la-ext"
            >
              Profil <ArrowUpRight size={13} aria-hidden />
            </a>
          )}
        </header>
        {faceit ? (
          <>
            <div className="la-id">
              {level != null && <span className={`la-level lvl-${level}`}>{level}</span>}
              <span className="la-id-main">
                <b>{faceit.nickname}</b>
                <small>{faceit.elo != null ? `${faceit.elo} ELO` : "ELO indisponibil"}{level != null ? `, nivel ${level}` : ""}</small>
              </span>
            </div>
            {progress && (
              <div className="la-progress">
                <span className="la-bar" aria-hidden><i style={{ width: `${progress.pct}%` }} /></span>
                <small>
                  {progress.toNext != null
                    ? `${progress.toNext} ELO până la nivelul ${progress.level + 1}`
                    : "Nivel maxim"}
                </small>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="la-copy">Leagă FACEIT ca să apari în clasament și să intri la turneele cu nivel minim.</p>
            <a href="/api/faceit/start" className="btn-primary btn-sm la-cta">Conectează FACEIT</a>
          </>
        )}
      </section>

      <section className="la-card la-discord" data-linked={Boolean(discord) || undefined} aria-label="Contul Discord">
        <header className="la-head">
          <span className="la-brand"><DiscordMark /> Discord</span>
          {discord && <Link href="/cont/setari#conexiuni" className="la-ext">Gestionează</Link>}
        </header>
        {discord ? (
          <div className="la-id">
            <span className="la-id-main">
              <b>{discord}</b>
              <small>Conectat, primești anunțurile de turneu</small>
            </span>
            {DISCORD_INVITE && (
              <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
                Serverul BLG <ArrowUpRight size={13} aria-hidden />
              </a>
            )}
          </div>
        ) : (
          <>
            <p className="la-copy">Pe Discord vin check-in-urile, meciurile și echipele.</p>
            <a href="/api/discord/start" className="btn-primary btn-sm la-cta">Conectează Discord</a>
          </>
        )}
      </section>
    </div>
  );
}
