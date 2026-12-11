import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getTournamentDetail } from "../../lib/db/queries/tournaments";
import { getGamesMap } from "../../lib/db/queries/games";
import { roFormat } from "../../lib/datetime";
import { formatPrize } from "../../lib/tournament/prize";

export const revalidate = 3600;
export const alt = "Turneu Esports BLG Hub Moldova";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function TournamentOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [logo, tn, games] = await Promise.all([
    readFile(join(process.cwd(), "public/logo-blghub.png")),
    getTournamentDetail(slug).catch(() => undefined),
    getGamesMap(),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const g = tn ? games[tn.gameSlug] : undefined;
  const title = tn?.name ?? "Turneu Esports Moldova";
  const gameLabel = g?.name ?? tn?.gameSlug?.toUpperCase() ?? "ESPORTS";
  const modeLabel = tn ? (tn.mode === "solo" ? "1V1 SOLO" : "PE ECHIPE") : "MOLDOVA";
  const when = tn?.startsAt ? roFormat(tn.startsAt, { day: "numeric", month: "long", year: "numeric" }) : null;
  const prize = tn ? formatPrize(tn.prize, "") : "";
  const champ = tn?.status === "past" ? tn.winner : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#07060C",
          backgroundImage:
            "radial-gradient(ellipse 960px 540px at 80% 35%, rgba(139,92,246,0.34), rgba(7,6,12,0) 70%)",
          position: "relative",
          color: "#F3F0FF",
          padding: "56px 68px",
        }}
      >
        {[
          { top: 24, left: 24, borderTop: "3px solid #8B5CF6", borderLeft: "3px solid #8B5CF6" },
          { top: 24, right: 24, borderTop: "3px solid #8B5CF6", borderRight: "3px solid #8B5CF6" },
          { bottom: 24, left: 24, borderBottom: "3px solid #8B5CF6", borderLeft: "3px solid #8B5CF6" },
          { bottom: 24, right: 24, borderBottom: "3px solid #8B5CF6", borderRight: "3px solid #8B5CF6" },
        ].map((s, i) => (
          <div key={i} style={{ position: "absolute", width: 48, height: 48, ...s }} />
        ))}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "10px 20px",
              border: "1px solid rgba(139,92,246,0.55)",
              borderRadius: 8,
              background: "rgba(139,92,246,0.16)",
              fontSize: 22,
              color: "#DDD6FE",
              letterSpacing: "0.06em",
            }}
          >
            <span>{gameLabel.toUpperCase()}</span>
            <span>•</span>
            <span>{modeLabel}</span>
          </div>
          <img src={logoSrc} alt="" width={180} height={121} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 980 }}>
          <div
            style={{
              fontSize: title.length > 34 ? 54 : 66,
              fontWeight: 700,
              lineHeight: 1.08,
              display: "flex",
            }}
          >
            {title}
          </div>
          {tn?.location && (
            <div style={{ fontSize: 26, color: "#A79EC0", display: "flex" }}>
              {tn.location} • Republica Moldova
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(139,92,246,0.28)",
            paddingTop: 24,
            fontSize: 24,
          }}
        >
          <div style={{ display: "flex", gap: 40 }}>
            {when && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 16, color: "#9C92B8" }}>DATA</span>
                <span>{when}</span>
              </div>
            )}
            {prize && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 16, color: "#9C92B8" }}>FOND DE PREMII</span>
                <span style={{ color: "#E6B84E", fontWeight: 700 }}>{prize}</span>
              </div>
            )}
            {champ && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 16, color: "#9C92B8" }}>CAMPION</span>
                <span style={{ color: "#E6B84E", fontWeight: 700 }}>{champ}</span>
              </div>
            )}
          </div>
          <div style={{ color: "#C4B5FD", fontWeight: 700, letterSpacing: "0.06em", display: "flex" }}>
            BLGHUB.MD
          </div>
        </div>
      </div>
    ),
    size,
  );
}
