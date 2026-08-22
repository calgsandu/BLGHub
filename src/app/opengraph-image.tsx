import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "BLG Hub";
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
          alignItems: "center",
          justifyContent: "center",
          background: "#07060C",
          backgroundImage:
            "radial-gradient(ellipse 900px 500px at 50% 50%, rgba(124,58,237,0.35), rgba(7,6,12,0) 70%)",
          position: "relative",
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

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} alt="" width={620} height={416} />
      </div>
    ),
    size,
  );
}
