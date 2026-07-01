import type { CSSProperties, ReactNode } from "react";

type GlitchTextProps = {
  children: string;
  speed?: number;
  enableShadows?: boolean;
  enableOnHover?: boolean;
  className?: string;
};

type GlitchStyle = CSSProperties & {
  "--after-duration": string;
  "--before-duration": string;
  "--after-shadow": string;
  "--before-shadow": string;
  "--glitch-offset": string;
};

export default function GlitchText({
  children,
  speed = 1,
  enableShadows = true,
  enableOnHover = true,
  className = "",
}: GlitchTextProps): ReactNode {
  const inlineStyles: GlitchStyle = {
    "--after-duration": `${speed * 3}s`,
    "--before-duration": `${speed * 2}s`,
    "--after-shadow": enableShadows ? "-0.035em 0 var(--blg-live-red)" : "none",
    "--before-shadow": enableShadows ? "0.035em 0 var(--blg-cyan)" : "none",
    "--glitch-offset": "0.035em",
  };

  const hoverClass = enableOnHover ? "enable-on-hover" : "";

  return (
    <span
      className={`glitch ${hoverClass} ${className}`}
      style={inlineStyles}
      data-text={children}
    >
      {children}
    </span>
  );
}
