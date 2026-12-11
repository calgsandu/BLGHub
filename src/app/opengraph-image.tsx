import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "BLG Hub (blghub.md) — Turnee Esports în Republica Moldova";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/logo-blghub.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#07060C",
          backgroundImage:
            "radial-gradient(ellipse 920px 520px at 50% 45%, rgba(124,58,237,0.38), rgba(7,6,12,0) 72%)",
          position: "relative",
          color: "#F3F0FF",
          padding: "56px 72px",
        }}
      >
        {/* scanlines */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 6px)",
          }}
        />
        {/* HUD corners */}
        {[
          { top: 28, left: 28, borderTop: "3px solid #8B5CF6", borderLeft: "3px solid #8B5CF6" },
          { top: 28, right: 28, borderTop: "3px solid #8B5CF6", borderRight: "3px solid #8B5CF6" },
          { bottom: 28, left: 28, borderBottom: "3px solid #8B5CF6", borderLeft: "3px solid #8B5CF6" },
          { bottom: 28, right: 28, borderBottom: "3px solid #8B5CF6", borderRight: "3px solid #8B5CF6" },
        ].map((s, i) => (
          <div key={i} style={{ position: "absolute", width: 56, height: 56, ...s }} />
        ))}

        <img src={logoSrc} alt="" width={440} height={296} />

        <div
          style={{
            marginTop: 22,
            fontSize: 38,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textAlign: "center",
            display: "flex",
          }}
        >
          TURNEE ESPORTS ÎN REPUBLICA MOLDOVA
        </div>

        <div
          style={{
            marginTop: 14,
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 22,
            color: "#C4B5FD",
            letterSpacing: "0.06em",
          }}
        >
          <span>CS2</span>
          <span>•</span>
          <span>EA FC 26</span>
          <span>•</span>
          <span>UFC</span>
          <span>•</span>
          <span>CLASH ROYALE</span>
          <span>•</span>
          <span style={{ color: "#E6B84E" }}>BLGHUB.MD</span>
        </div>
      </div>
    ),
    size,
  );
}
