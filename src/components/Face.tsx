import { useEffect, useRef } from "react";
import { motion } from "motion/react";

export type Mood = "smile" | "happy" | "focused" | "surprised" | "sleepy" | "listening" | "unsure";

// Every eye and mouth is one curve, so a mood change can morph instead of swapping.
const eye = (x: number, a: number, c: number, b: number, w: number) => `M ${x - w} ${a} Q ${x} ${c} ${x + w} ${b}`;
const MOODS: Record<Mood, { l: string; r: string; stroke: number; mouth: string; open: number; brow: number }> = {
  smile: { l: eye(70, 90, 97, 104, 0), r: eye(130, 90, 97, 104, 0), stroke: 15, mouth: "M 80 124 Q 100 142 120 124", open: 0, brow: 0 },
  happy: { l: eye(70, 102, 80, 102, 13), r: eye(130, 102, 80, 102, 13), stroke: 9, mouth: "M 74 118 Q 100 168 126 118", open: 1, brow: 0 },
  focused: { l: eye(70, 95, 98, 102, 0), r: eye(130, 95, 98, 102, 0), stroke: 14, mouth: "M 86 128 Q 100 137 114 128", open: 0, brow: 1 },
  surprised: { l: eye(70, 90, 95, 100, 0), r: eye(130, 90, 95, 100, 0), stroke: 21, mouth: "M 91 130 Q 100 148 109 130", open: 1, brow: 0 },
  sleepy: { l: eye(70, 98, 110, 98, 13), r: eye(130, 98, 110, 98, 13), stroke: 8, mouth: "M 92 130 Q 100 142 108 130", open: 1, brow: 0 },
  listening: { l: eye(70, 86, 94, 102, 0), r: eye(130, 86, 94, 102, 0), stroke: 16, mouth: "M 90 128 Q 101 136 114 125", open: 0, brow: 0 },
  unsure: { l: eye(70, 92, 97, 102, 0), r: eye(130, 92, 97, 102, 0), stroke: 14, mouth: "M 84 134 Q 100 122 118 131", open: 0, brow: 0 },
};

const INK = "#2A1240";

export default function Face({ mood = "smile", look = "awake", follow = false, className = "" }: { mood?: Mood; look?: string; follow?: boolean; className?: string }) {
  const m = MOODS[mood];
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!follow) return;
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const far = Math.max(1, Math.hypot(dx, dy) / 260);
      el.style.setProperty("--ex", `${(dx / 260 / far) * 9}px`);
      el.style.setProperty("--ey", `${(dy / 260 / far) * 8}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [follow]);

  const spring = { type: "spring" as const, stiffness: 320, damping: 24 };
  return (
    <svg ref={ref} viewBox="0 0 200 200" className={`face ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD764" />
          <stop offset=".55" stopColor="#FFB03F" />
          <stop offset="1" stopColor="#FF7A3C" />
        </linearGradient>
      </defs>
      {look === "glowing" && <path d="M 22 100 A 78 80 0 0 1 178 100" fill="none" stroke="#F6EEFF" strokeWidth="11" />}
      {look === "blazing" && (
        <path fill="#FF6B3D" d="M 40 62 Q 34 30 52 14 Q 56 32 70 36 Q 78 10 100 -2 Q 104 22 122 32 Q 134 26 142 10 Q 164 32 160 62 Z" />
      )}
      <circle cx="100" cy="106" r="80" fill="url(#sun)" />
      <ellipse cx="48" cy="122" rx="12" ry="8" fill="#FF5A3C" opacity=".45" />
      <ellipse cx="152" cy="122" rx="12" ry="8" fill="#FF5A3C" opacity=".45" />

      {look !== "bright" && (
        <g className="eyes">
          <g className="blink">
            <motion.path initial={false} animate={{ d: m.l, strokeWidth: m.stroke }} transition={spring} fill="none" stroke={INK} strokeLinecap="round" />
            <motion.path initial={false} animate={{ d: m.r, strokeWidth: m.stroke }} transition={spring} fill="none" stroke={INK} strokeLinecap="round" />
          </g>
          <motion.g initial={false} animate={{ opacity: m.brow, y: m.brow ? 0 : -6 }} stroke={INK} strokeWidth="7" strokeLinecap="round">
            <path d="M 58 75 Q 69 70 80 74" />
            <path d="M 142 75 Q 131 70 120 74" />
          </motion.g>
        </g>
      )}
      <motion.path initial={false} animate={{ d: m.mouth, fillOpacity: m.open }} transition={spring} fill={INK} stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />

      {look === "dozy" && (
        <g>
          <path fill="#7A4BC2" d="M 34 64 Q 52 2 122 6 Q 184 12 193 76 Q 178 54 162 64 Q 100 38 34 64 Z" />
          <path fill="none" stroke="#F6EEFF" strokeWidth="13" strokeLinecap="round" d="M 36 66 Q 100 38 162 66" />
          <circle cx="188" cy="78" r="11" fill="#F6EEFF" />
        </g>
      )}
      {look === "warm" && (
        <g>
          <path fill="none" stroke="#F6EEFF" strokeWidth="17" d="M 31 66 Q 100 44 169 66" />
          <path fill="none" stroke="#E0457B" strokeWidth="5" d="M 31 66 Q 100 44 169 66" />
        </g>
      )}
      {look === "bright" && (
        <g fill={INK}>
          <path d="M 42 84 H 94 Q 96 116 70 118 Q 42 118 42 84 Z" />
          <path d="M 106 84 H 158 Q 158 118 130 118 Q 104 116 106 84 Z" />
          <path d="M 22 86 Q 100 76 178 86 L 177 93 Q 100 85 23 93 Z" />
          <path d="M 52 92 L 64 92 L 56 106 Z M 116 92 L 128 92 L 120 106 Z" fill="#8E63C9" />
        </g>
      )}
      {look === "glowing" && (
        <g fill="#E0457B">
          <rect x="8" y="84" width="26" height="46" rx="12" />
          <rect x="166" y="84" width="26" height="46" rx="12" />
        </g>
      )}
    </svg>
  );
}
