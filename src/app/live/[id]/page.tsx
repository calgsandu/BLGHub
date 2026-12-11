import Link from "next/link";
import { notFound } from "next/navigation";
import { getGamesMap } from "../../lib/db/queries/games";
import { getMatchDetail, getCommentaryForMatch } from "../../lib/db/queries/live";
import { youtubeIdFromUrl } from "../../lib/tournament/live";
import { Poller } from "../../components/Poller";
import "../live.css";
import { roFormat } from "../../lib/datetime";
import { abs, breadcrumbs, clip, JsonLd, ORG_REF, pageMeta } from "../../lib/seo";

export const revalidate = 15;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const matchId = Number(id);
  if (!Number.isInteger(matchId) || matchId <= 0) notFound();
  const m = await getMatchDetail(matchId);
  if (!m) notFound();

  const g = (await getGamesMap())[m.game];
  const stage = m.roundLabel ?? "Meci";
  const unseeded = m.a === "TBD" && m.b === "TBD";
  const scorePart =
    m.status === "done" && m.scoreMode === "score"
      ? `Scor final ${m.sa}–${m.sb}.`
      : m.status === "live"
        ? `LIVE acum (${m.sa}–${m.sb}).`
        : "Meci programat.";

  return pageMeta({
    title: `${m.a} vs ${m.b} — ${g?.short ?? m.game} (${m.tournamentName})`,
    path: `/live/${m.matchId}`,
    description: clip(`${m.a} vs ${m.b} în ${m.tournamentName} (${g?.name ?? m.game}, ${stage}, BO${m.bestOf}). ${scorePart} Transmisiune și desfășurare pe BLG Hub Moldova.`),
    // Sloturile goale (TBD vs TBD) din bracket nu trebuie indexate.
    noindex: unseeded,
  });
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const matchId = Number(id);
  if (!Number.isInteger(matchId) || matchId <= 0) notFound();
  const m = await getMatchDetail(matchId);
  if (!m) notFound();

  const [GAMES, comments] = await Promise.all([getGamesMap(), getCommentaryForMatch(matchId)]);
  const g = GAMES[m.game];
  const ytId = youtubeIdFromUrl(m.streamUrl);
  const stage = m.roundLabel ?? "Meci";
  const dateStr = m.startsAt
    ? roFormat(m.startsAt, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  const path = `/live/${m.matchId}`;
  const jsonLd: Record<string, unknown>[] = [
    ...(m.startsAt
      ? [
          {
            "@type": "SportsEvent",
            "@id": abs(`${path}#match`),
            name: `${m.a} vs ${m.b} — ${m.tournamentName}`,
            url: abs(path),
            sport: g?.name ?? "Esports",
            startDate: m.startsAt.toISOString(),
            endDate: new Date(m.startsAt.getTime() + 2 * 3600_000).toISOString(),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
            location: { "@type": "VirtualLocation", url: abs(path) },
            organizer: ORG_REF,
            superEvent: {
              "@type": "SportsEvent",
              "@id": abs(`/turnee/${m.tournamentSlug}#event`),
              name: m.tournamentName,
              url: abs(`/turnee/${m.tournamentSlug}`),
            },
            competitor: [
              ...(m.a !== "TBD" ? [{ "@type": "SportsTeam", name: m.a }] : []),
              ...(m.b !== "TBD" ? [{ "@type": "SportsTeam", name: m.b }] : []),
            ],
          },
        ]
      : []),
    ...(ytId
      ? [
          {
            "@type": "VideoObject",
            name: `${m.a} vs ${m.b} — ${m.tournamentName} (${g?.short ?? m.game})`,
            description: `Stream și reluare pentru meciul ${m.a} vs ${m.b} din turneul ${m.tournamentName}, organizat de BLG Hub în Moldova.`,
            thumbnailUrl: [`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`],
            embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
            uploadDate: (m.startsAt ?? new Date()).toISOString(),
            ...(m.status === "live"
              ? {
                  publication: {
                    "@type": "BroadcastEvent",
                    isLiveBroadcast: true,
                    startDate: (m.startsAt ?? new Date()).toISOString(),
                  },
                }
              : {}),
          },
        ]
      : []),
    breadcrumbs([
      { name: "Turnee", path: "/turnee" },
      { name: m.tournamentName, path: `/turnee/${m.tournamentSlug}` },
      { name: `${m.a} vs ${m.b}`, path },
    ]),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      {m.status !== "done" && <Poller />}
      <section className="page-hero">
        <h1>{m.a} <span className="accent">vs</span> {m.b}</h1>
        <p>{g?.short ?? m.game}, {stage}, BO{m.bestOf}</p>
      </section>

      <div className="ls-wrap">
        <section className="ls-section match-detail-section">
          <div className="match-board">
            <div className={`match-side${m.winnerSlot === 1 ? " is-winner" : ""}`}>
              <span className="name">{m.a}</span>
              <span className="score">{m.scoreMode === "winner_only" ? (m.winnerSlot === 1 ? "✓" : "–") : m.sa}</span>
            </div>
            <div className="match-mid">
              {m.status === "live" && <span className="match-status live"><span className="dot" />LIVE</span>}
              {m.status === "pending" && <span className="match-status">{dateStr ?? "Programat"}</span>}
              {m.status === "done" && <span className="match-status">Final</span>}
            </div>
            <div className={`match-side right${m.winnerSlot === 2 ? " is-winner" : ""}`}>
              <span className="name">{m.b}</span>
              <span className="score">{m.scoreMode === "winner_only" ? (m.winnerSlot === 2 ? "✓" : "–") : m.sb}</span>
            </div>
          </div>

          {ytId && (
            <div className="live-stage" style={{ marginTop: 24 }}>
              <iframe
                key={ytId}
                className="player"
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0`}
                title={`${m.a} vs ${m.b}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          )}

          <div className="live-cmt">
            <h2 className="ls-title" style={{ marginBottom: 4 }}>Desfășurare</h2>
            {comments.length === 0 ? (
              <p className="body-s" style={{ color: "var(--fg-4)" }}>Niciun update încă.</p>
            ) : (
              <ul className="live-cmt-list">
                {comments.map((c) => (
                  <li key={c.id} className={`live-cmt-item kind-${c.kind}`}>
                    <span className="live-cmt-time">
                      {roFormat(c.createdAt, { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    {c.body}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="match-detail-actions">
            <Link href="/live" className="ls-ghost-btn">← Live acum</Link>
            <Link href={`/turnee/${m.tournamentSlug}`} className="ls-ghost-btn">Turneul →</Link>
          </div>
        </section>
      </div>
    </>
  );
}
