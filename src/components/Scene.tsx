import { ReactNode, useEffect, useRef, useState } from "react";
import Face, { Mood } from "./Face";

interface Props {
  progress: number; // 0 = golden hour, 1 = the sun has set
  moving?: boolean;
  mood: Mood;
  look: string;
  follow?: boolean;
  horizon?: number; // share of the height
  phoneHorizon?: number;
  centre?: number; // share of the width where the road meets the sky
  quiet?: boolean; // keep the near part of the road clear for text
  className?: string;
  children?: ReactNode;
}

const mix = (a: number[], b: number[], t: number, alpha = 1) =>
  `rgba(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")},${alpha})`;

// Scattered once with a fixed seed, so the same sky comes back every night.
const STARS = (() => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 90 }, () => {
    const y = rand() ** 1.5 * 52;
    return `${(rand() * 100).toFixed(1)}vw ${y.toFixed(1)}vh 0 ${(rand() * 0.9 - 0.4).toFixed(1)}px ${rand() > 0.75 ? "#FFD98A" : "#E9DDFB"}`;
  }).join(",");
})();

const hill = (x: number, a: number, b: number, c: number) =>
  0.5 + 0.3 * Math.sin(x * a + c) + 0.2 * Math.sin(x * b + c * 2.3);

const PHONE = matchMedia("(max-width: 759px)");

export default function Scene({ progress, moving = false, mood, look, follow, horizon: wide = 0.6, phoneHorizon, centre: side = 0.5, quiet = false, className = "", children }: Props) {
  const [phone, setPhone] = useState(PHONE.matches);
  useEffect(() => {
    const on = () => setPhone(PHONE.matches);
    PHONE.addEventListener("change", on);
    return () => PHONE.removeEventListener("change", on);
  }, []);
  const horizon = phone ? phoneHorizon ?? wide : wide;
  const centre = phone ? 0.5 : side;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ progress, moving });
  live.current = { progress, moving };
  const wake = useRef(() => {});

  useEffect(() => {
    const el = wrap.current!;
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, raf = 0, last = 0, speed = 0, offset = 0;

    const draw = () => {
      const t = live.current.progress;
      const hy = h * horizon;
      const cx = w * centre;
      const depth = h - hy;
      g.clearRect(0, 0, w, h);

      // Two ridgelines that dip where the road goes through.
      const ridge = (height: number, a: number, b: number, c: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(0, hy + 1);
        for (let x = 0; x <= w + 12; x += 12) {
          const gap = Math.min(1, Math.abs(x - cx) / (Math.min(w, 900) * 0.42));
          g.lineTo(x, hy - height * hill(x / 100, a, b, c) * gap * gap);
        }
        g.lineTo(w + 12, hy + 1);
        g.fill();
      };
      ridge(depth * 0.42, 0.5, 1.3, 1, mix([134, 56, 128], [52, 25, 88], t));
      ridge(depth * 0.24, 0.8, 2.1, 4, mix([92, 38, 112], [38, 18, 68], t));

      const ground = g.createLinearGradient(0, hy, 0, h);
      ground.addColorStop(0, mix([92, 38, 112], [38, 18, 68], t));
      ground.addColorStop(1, "#1F1036");
      g.fillStyle = ground;
      g.fillRect(0, hy, w, depth);

      // Road. p is closeness: 0 at the horizon, 1 at the bottom of the screen.
      const half = Math.max(Math.min(w * 0.42, 560), 230);
      const quad = (x1: number, x2: number, p1: number, p2: number, fill: string | CanvasGradient) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(cx + x1 * p1, hy + depth * p1);
        g.lineTo(cx + x2 * p1, hy + depth * p1);
        g.lineTo(cx + x2 * p2, hy + depth * p2);
        g.lineTo(cx + x1 * p2, hy + depth * p2);
        g.fill();
      };
      quad(-half, half, 0.004, 1, mix([62, 28, 84], [27, 13, 48], t));
      const line = mix([255, 193, 69], [255, 150, 90], t);
      const edge = g.createLinearGradient(0, hy, 0, h);
      edge.addColorStop(0, line);
      edge.addColorStop(phone ? 0.42 : 1, phone ? mix([255, 193, 69], [255, 150, 90], t, 0) : line); // text sits on the road on phones
      quad(-half * 0.95, -half * 0.92, 0.004, 1, edge);
      quad(half * 0.92, half * 0.95, 0.004, 1, edge);

      const gap = 1.5;
      for (let i = 0; i < 26; i++) {
        const z = 0.7 + ((((i * gap - offset) % (26 * gap)) + 26 * gap) % (26 * gap));
        const near = Math.min(1, 1 / z);
        const far = 1 / (z + 0.62);
        const fade = quiet || phone ? Math.min(1, Math.max(0, ((phone ? 0.26 : 0.36) - far) / 0.12)) : 1;
        g.globalAlpha = fade;
        if (near > far && fade > 0) quad(-half * 0.018, half * 0.018, far, near, line);
        g.globalAlpha = 1;
        if (i % 2 === 0) {
          const p = 1 / z;
          const size = Math.max(1, 5 * p);
          g.fillStyle = "#FFD98A";
          for (const side of [-1, 1]) {
            const x = cx + side * half * 1.12 * p;
            const y = hy + depth * p;
            g.fillRect(x - size / 2, y - 44 * p, size, size * 1.5);
            g.fillStyle = "rgba(246,238,255,.32)";
            g.fillRect(x - size / 4, y - 44 * p + size * 1.5, size / 2, 44 * p - size * 1.5);
            g.fillStyle = "#FFD98A";
          }
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (now - last < 30) { raf = requestAnimationFrame(frame); return; } // about 30 frames a second is plenty
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const goal = live.current.moving && !calm.matches ? 2.6 : 0;
      speed += (goal - speed) * Math.min(1, dt * 1.4); // rolls to a stop
      offset += speed * dt;
      draw();
      if (goal || speed > 0.02) raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      if (!raf) { last = performance.now() - 34; raf = requestAnimationFrame(frame); }
    };

    const size = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      const dpr = Math.min(1.5, devicePixelRatio || 1);
      cv.width = w * dpr;
      cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const face = Math.min(h * 0.36, w * (phone ? 0.4 : 0.3), 330);
      el.style.setProperty("--face", `${face}px`);
      draw();
    });
    size.observe(el);
    return () => { size.disconnect(); cancelAnimationFrame(raf); };
  }, [horizon, centre, quiet, phone]);

  useEffect(() => wake.current(), [moving, Math.round(progress * 400)]);

  const t = Math.min(1, Math.max(0, progress));
  return (
    <div ref={wrap} className={`scene ${className}`} style={{ "--hy": `${horizon * 100}%`, "--cx": `${centre * 100}%`, "--t": t } as React.CSSProperties}>
      <div className="sky night" />
      <div className="sky stars" style={{ opacity: Math.max(0, t * 1.5 - 0.5) }}><i style={{ boxShadow: STARS }} /></div>
      <div className="sky dusk" style={{ opacity: 1 - t * 0.94 }} />
      <div className="sky shade" />
      <div className="cloud c1" /><div className="cloud c2" /><div className="cloud c3" />
      <div className="sun-spot"><Face mood={mood} look={look} follow={follow} /></div>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="scene-body">{children}</div>
    </div>
  );
}
