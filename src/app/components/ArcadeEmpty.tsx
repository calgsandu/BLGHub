"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../lib/usePrefersReducedMotion";

type Cta = { href: string; label: string; external?: boolean };
type Props = {
  title: string;
  message: string;
  cta?: Cta;
  /** Score reached before the screen flashes GAME OVER and resets. */
  target?: number;
};

// Logical canvas size. CSS scales it up; a little softness reads as CRT.
// 21:9 so the court fills the container's full width instead of a boxed 720px.
const W = 840;
const H = 360;
const PADDLE_H = 64;
const PADDLE_W = 9;

type State = {
  bx: number; by: number; vx: number; vy: number;
  py: number;       // player paddle center y
  cy: number;       // cpu paddle center y
  targetPy: number; // where the pointer wants the player paddle
  sp: number; sc: number;
  running: boolean;
  over: boolean;
};

function freshBall(s: State, toLeft: boolean) {
  s.bx = W / 2;
  s.by = H / 2;
  const speed = 7.2;
  const angle = (Math.random() * 0.6 - 0.3); // shallow-ish serve
  s.vx = (toLeft ? -1 : 1) * speed * Math.cos(angle);
  s.vy = speed * Math.sin(angle) + (Math.random() - 0.5);
}

export function ArcadeEmpty({ title, message, cta, target = 5 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<State | null>(null);
  const rafRef = useRef<number>(0);
  // latest loop closure, reachable from handlers without re-subscribing
  const stepRef = useRef<() => void>(() => {});
  const [started, setStarted] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const s: State =
      stateRef.current ??
      (stateRef.current = {
        bx: W / 2, by: H / 2, vx: 0, vy: 0,
        py: H / 2, cy: H / 2, targetPy: H / 2,
        sp: 0, sc: 0, running: false, over: false,
      });

    const css = (v: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#fff";
    const purple = css("--blg-purple-400") || "#9F67F0";
    const dim = "rgba(196,166,247,0.28)";

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);

      // center net
      ctx.strokeStyle = dim;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 12);
      ctx.lineTo(W / 2, H - 12);
      ctx.stroke();
      ctx.setLineDash([]);

      // score
      ctx.fillStyle = dim;
      ctx.font = "700 44px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(s.sp), W / 2 - 60, 56);
      ctx.fillText(String(s.sc), W / 2 + 60, 56);

      // paddles
      ctx.fillStyle = "#EDE7FB";
      ctx.fillRect(20, s.py - PADDLE_H / 2, PADDLE_W, PADDLE_H);
      ctx.fillRect(W - 20 - PADDLE_W, s.cy - PADDLE_H / 2, PADDLE_W, PADDLE_H);

      // ball
      ctx.fillStyle = purple;
      ctx.fillRect(s.bx - 6, s.by - 6, 12, 12);
    }

    function step() {
      // player paddle eases toward pointer target
      s.py += (s.targetPy - s.py) * 0.35;
      s.py = Math.max(PADDLE_H / 2, Math.min(H - PADDLE_H / 2, s.py));

      // cpu tracks ball, capped speed (beatable)
      const cpuSpeed = 5.4;
      if (s.cy < s.by - 8) s.cy += Math.min(cpuSpeed, s.by - s.cy);
      else if (s.cy > s.by + 8) s.cy -= Math.min(cpuSpeed, s.cy - s.by);
      s.cy = Math.max(PADDLE_H / 2, Math.min(H - PADDLE_H / 2, s.cy));

      s.bx += s.vx;
      s.by += s.vy;

      // top / bottom
      if (s.by < 8) { s.by = 8; s.vy = Math.abs(s.vy); }
      if (s.by > H - 8) { s.by = H - 8; s.vy = -Math.abs(s.vy); }

      // player paddle. The trailing bound widens by one frame of travel so a fast
      // ball can't step straight past the 15px-wide hit window.
      if (s.bx - 6 < 20 + PADDLE_W && s.bx > 20 - Math.abs(s.vx) && s.vx < 0) {
        if (Math.abs(s.by - s.py) < PADDLE_H / 2 + 6) {
          s.vx = Math.abs(s.vx) * 1.04;
          s.vy += (s.by - s.py) * 0.12;
        }
      }
      // cpu paddle
      if (s.bx + 6 > W - 20 - PADDLE_W && s.bx < W - 20 + Math.abs(s.vx) && s.vx > 0) {
        if (Math.abs(s.by - s.cy) < PADDLE_H / 2 + 6) {
          s.vx = -Math.abs(s.vx) * 1.04;
          s.vy += (s.by - s.cy) * 0.12;
        }
      }

      // clamp ball speed
      s.vx = Math.max(-15, Math.min(15, s.vx));
      s.vy = Math.max(-10, Math.min(10, s.vy));

      // scoring
      if (s.bx < -10) { s.sc += 1; freshBall(s, false); }
      if (s.bx > W + 10) { s.sp += 1; freshBall(s, true); }

      if (s.sp >= target || s.sc >= target) {
        s.running = false;
        s.over = true;
      }

      draw();
      if (s.running) rafRef.current = requestAnimationFrame(step);
    }

    stepRef.current = step;
    draw();

    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  function pointerY(clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return H / 2;
    const r = canvas.getBoundingClientRect();
    return ((clientY - r.top) / r.height) * H;
  }

  function startGame() {
    const s = stateRef.current;
    if (!s) return;
    if (s.over) { s.sp = 0; s.sc = 0; s.over = false; }
    if (s.running) return;
    freshBall(s, Math.random() > 0.5);
    s.running = true;
    setStarted(true);
    rafRef.current = requestAnimationFrame(stepRef.current);
  }

  return (
    <section className="arcade">
      <div className="arcade-copy">
        <h2 className="arcade-title">{title}</h2>
        <p className="arcade-msg">{message}</p>
      </div>

      <div className="arcade-screen" data-running={started}>
        <canvas
          ref={canvasRef}
          className="arcade-canvas"
          role="img"
          aria-label="Mini-joc Pong: mută paleta ca să te distrezi cât aștepți."
          onPointerDown={() => startGame()}
          onPointerMove={(e) => {
            const s = stateRef.current;
            if (s) s.targetPy = pointerY(e.clientY);
          }}
          onTouchMove={(e) => {
            const s = stateRef.current;
            if (s && e.touches[0]) {
              s.targetPy = pointerY(e.touches[0].clientY);
            }
          }}
        />
        {!started && (
          <button type="button" className="arcade-start" onClick={startGame}>
            <span className="arcade-start-blink">▶ Press start</span>
            <span className="arcade-start-hint">
              {reduced ? "Apasă ca să pornești" : "Mișcă paleta cu mouse-ul sau degetul"}
            </span>
          </button>
        )}
      </div>

      {cta &&
        (cta.external ? (
          <a href={cta.href} target="_blank" rel="noreferrer" className="btn-primary arcade-cta">
            {cta.label}<span className="arrow">→</span>
          </a>
        ) : (
          <Link href={cta.href} className="btn-primary arcade-cta">
            {cta.label}<span className="arrow">→</span>
          </Link>
        ))}
    </section>
  );
}
