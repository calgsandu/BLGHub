import Link from "next/link";
import { tournamentArt } from "../lib/steam";
import { getGamesMap } from "../lib/db/queries/games";
import { getActiveTournaments, type TournamentView } from "../lib/db/queries/tournaments";
import { getLiveMatches, type LiveMatchView } from "../lib/db/queries/live";
import { countOccupiedSlots } from "../lib/db/queries/enrollment";
import { checkinWindow } from "../lib/tournament/checkin";
import { tournamentEnrollmentPath } from "../lib/tournament/registration";
import { formatPrize } from "../lib/tournament/prize";
import { Winners } from "../components/Winners";
import { TournamentEmptyState } from "../components/TournamentEmptyState";
import { TournamentFeatured } from "../components/TournamentFeatured";
import { roFormat } from "../lib/datetime";

export const revalidate = 60;

export const metadata = { title: "Turnee", alternates: { canonical: "/turnee" } };

type Phase = "active" | "viitoare";

function phaseOf(t: TournamentView, liveTournamentIds: Set<number>, now: Date): Phase {
  if (liveTournamentIds.has(t.id)) return "active";
  if (t.status === "full") return "active";
  if (t.startsAt && t.startsAt <= now) return "active";
  return "viitoare";
}

function fmtDate(d: Date | null): string {
  return d
    ? roFormat(d, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : "—";
}

export default async function TurneePage({
  searchParams,
}: {
  searchParams: Promise<{ stare?: string }>;
}) {
  const { stare } = await searchParams;
  const now = new Date();
  const [GAMES, current, liveMatches] = await Promise.all([
    getGamesMap(), getActiveTournaments(), getLiveMatches(),
  ]);
  const liveIds = new Set(liveMatches.map((m) => m.tournamentId));

  const buckets: Record<Phase, TournamentView[]> = { active: [], viitoare: [] };
  for (const t of current) if (t.status !== "past") buckets[phaseOf(t, liveIds, now)].push(t);

  const occupied = new Map<number, number>();
  for (const t of [...buckets.active, ...buckets.viitoare]) {
    if (t.maxSlots) occupied.set(t.id, await countOccupiedSlots(t.id));
  }

  // ponytail: turneele încheiate sunt mereu listate dedesubt, deci n-au tab propriu;
  // vechiul ?stare=incheiate cade pe faza implicită.
  const wanted: Phase | null = stare === "active" || stare === "viitoare" ? stare : null;
  const phase: Phase = wanted && buckets[wanted].length > 0
    ? wanted
    : buckets.active.length > 0 ? "active" : "viitoare";
  // Taburile au sens doar când ambele faze au turnee — altfel sunt „0” pe butoane.
  const showTabs = buckets.active.length > 0 && buckets.viitoare.length > 0;

  const TABS: { id: Phase; label: string; count: number }[] = [
    { id: "active", label: "În desfășurare", count: buckets.active.length },
    { id: "viitoare", label: "Înscrieri deschise", count: buckets.viitoare.length },
  ];
  const shown = buckets[phase];

  return (
    <>
      <section className="page-hero">
        <h1>Turnee <span className="accent">Esports</span></h1>
        <p>Solo, 1v1 sau pe echipe.</p>
      </section>

      <div className="ls-wrap">
        {showTabs && (
        <div className="tnt-tabs" role="tablist" aria-label="Filtrează turneele">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              href={`/turnee?stare=${tab.id}`}
              role="tab"
              aria-selected={phase === tab.id}
              className="tnt-tab"
              data-active={phase === tab.id}
            >
              {tab.id === "active" && buckets.active.some((t) => liveIds.has(t.id)) && (
                <span className="tnt-live-dot" aria-hidden />
              )}
              {tab.label}
              <span className="tnt-tab-count">{tab.count}</span>
            </Link>
          ))}
        </div>
        )}

        {shown.length === 0 ? (
          <TournamentEmptyState />
        ) : (
          <section id="inscrieri" className="ls-section">
            {!showTabs && (
              <div className="ls-head">
                <h2 className="ls-title">{phase === "active" ? "În desfășurare" : "Înscrieri deschise"}</h2>
              </div>
            )}
            {phase === "viitoare" && GAMES[shown[0].gameSlug] && (
              <TournamentFeatured tn={shown[0]} g={GAMES[shown[0].gameSlug]} />
            )}
            <div className="tnt-grid">
              {(phase === "viitoare" ? shown.slice(1) : shown).map((tn) => {
                const g = GAMES[tn.gameSlug];
                if (!g) return null;
                const unit = tn.mode === "solo" ? "jucători" : "echipe";
                const isLive = liveIds.has(tn.id);
                const tnLive: LiveMatchView[] = liveMatches.filter((m) => m.tournamentId === tn.id).slice(0, 2);
                const occ = occupied.get(tn.id);
                const win = checkinWindow({ startsAt: tn.startsAt, checkinOpensAt: null, checkinClosesAt: null });
                const checkinSoon = win && now < win.opensAt && phase === "viitoare";
                return (
                  <article
                    key={tn.id}
                    className="tnt-card"
                    style={{ ["--card-tint" as string]: g.tint } as React.CSSProperties}
                  >
                    <div className="tnt-poster" style={{ backgroundImage: tournamentArt(tn, g, "poster") }} />
                    <div className="tnt-top">
                      <span className="tnt-game-tag">{g.short} {tn.mode === "solo" ? "solo" : "echipe"}</span>
                      {isLive && <span className="tnt-pill live"><span className="tnt-live-dot" aria-hidden /> LIVE</span>}
                      {!isLive && tn.status === "closing" && <span className="tnt-pill closing">Se închide curând</span>}
                      {!isLive && tn.status === "open" && <span className="tnt-pill open">Deschis</span>}
                    </div>
                    <div className="tnt-body">
                      <Link href={`/turnee/${tn.slug}`} className="tnt-name td-name-link">{tn.name}</Link>
                      {tn.description && <p className="tnt-desc">{tn.description}</p>}
                      <div className="tnt-meta">
                        <div>
                          <span className="k">Start</span>
                          <span className="v">{fmtDate(tn.startsAt)}</span>
                        </div>
                        <div>
                          <span className="k">Fond de premii</span>
                          <span className="v big">{formatPrize(tn.prize)}</span>
                        </div>
                      </div>
                      {tn.format && (
                        <div className="caption" style={{ color: "var(--fg-4)" }}>Format: {tn.format}</div>
                      )}

                      {tnLive.length > 0 && (
                        <div className="tnt-live-matches">
                          {tnLive.map((m) => (
                            <div key={m.matchId} className="tnt-live-row">
                              <span className="tnt-live-teams">{m.a} <b>{m.sa}:{m.sb}</b> {m.b}</span>
                              {m.roundLabel && <span className="tnt-live-round">{m.roundLabel}</span>}
                            </div>
                          ))}
                        </div>
                      )}

                      {tn.maxSlots && occ != null && (
                        <div className="tnt-bar-meta">
                          <span>{occ}/{tn.maxSlots} {unit}</span>
                          <span className="tnt-bar" aria-hidden>
                            <span className="tnt-bar-fill" style={{ width: `${Math.min(100, (occ / tn.maxSlots) * 100)}%` }} />
                          </span>
                        </div>
                      )}
                      {checkinSoon && (
                        <div className="caption" style={{ color: "var(--fg-4)" }}>
                          Check-in: {fmtDate(win.opensAt)} → {fmtDate(win.closesAt)}
                        </div>
                      )}

                      {isLive ? (
                        <Link href={`/live/${tn.id}`} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Urmărește live →
                        </Link>
                      ) : phase === "active" ? (
                        <Link href={`/turnee/${tn.slug}`} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Vezi bracket →
                        </Link>
                      ) : (
                        <Link href={tournamentEnrollmentPath(tn.slug)} className="tnt-cta" style={{ display: "grid", placeItems: "center" }}>
                          Înscrie-te
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <Winners />
      </div>
    </>
  );
}
