import { FormEvent, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Face from "./Face";
import Scene from "./Scene";
import { check } from "../lib/api";
import { Check } from "../lib/coach";
import { Drive, Earned, Task } from "../lib/store";

interface AskProps {
  drive: Drive;
  task: Task;
  look: string;
  minutes: number;
  onDone: (wrote: string, result: Check, override?: boolean) => void;
  onBack: () => void;
}

export function Finish({ drive, task, look, minutes, onDone, onBack }: AskProps) {
  const [wrote, setWrote] = useState("");
  const [busy, setBusy] = useState(false);
  const [no, setNo] = useState<Check | null>(null);
  const sunset = drive.banked >= drive.target;

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!wrote.trim() || busy) return;
    setBusy(true);
    const result = await check(task.title, task.note, wrote);
    setBusy(false);
    if (result.ok) onDone(wrote, result);
    else setNo(result);
  };

  return (
    <Scene className="full finish" progress={drive.banked / drive.target} mood={no ? "unsure" : busy ? "focused" : "listening"} look={look} horizon={0.42}>
      <form className="sheet" onSubmit={send}>
        <h1>{sunset ? "That's sunset." : "Nice, you got there."} What did you get done?</h1>
        <p>{minutes} {minutes === 1 ? "minute" : "minutes"} on "{task.title}". Tell me like you'd tell a friend.</p>
        <textarea autoFocus rows={3} maxLength={2000} aria-label="What did you get done?" placeholder="Recorded the intro and cut it to 40 seconds. The ending still needs music." value={wrote} onChange={(e) => { setWrote(e.target.value); setNo(null); }} />
        <div role="alert">{no && <p className="nudge">{no.note}</p>}</div>
        <div className="row">
          <button type="button" className="plain dark" onClick={no ? () => onDone(wrote, no, true) : onBack}>
            {no ? "Count it anyway, for half" : sunset ? "" : "Keep driving"}
          </button>
          <button className="go" disabled={!wrote.trim() || busy}>{busy ? "Reading it" : no ? "Try again" : "Finish"}</button>
        </div>
      </form>
    </Scene>
  );
}

export interface Win { task: Task; result: Check; earned: Earned; points: number; override: boolean }

export function Won({ win, look, onClose }: { win: Win; look: string; onClose: () => void }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(still ? win.earned.total : 0);
  useEffect(() => {
    if (still) return;
    const start = performance.now();
    let raf = requestAnimationFrame(function run(now) {
      const p = Math.min(1, (now - start) / 1100);
      setShown(Math.round(win.earned.total * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(run);
    });
    return () => cancelAnimationFrame(raf);
  }, [still, win.earned.total]);

  const up = win.earned.unlocked;
  return (
    <div className="won">
      <motion.div className="won-face" initial={still ? false : { y: 320, rotate: -14 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 11 }}>
        <Face mood="happy" look={look} />
      </motion.div>
      <h1>{up ? `New look unlocked: ${up.name}.` : `"${win.task.title}" is done.`}</h1>
      <p className="won-note">{win.override ? "Counted on your word." : win.result.note}</p>
      <ul className="bill">
        {win.earned.lines.map((l) => <li key={l.label}><span>{l.label}</span><b>+{l.points}</b></li>)}
        <li className="sum"><span>This drive</span><b>+{shown}</b></li>
      </ul>
      <button className="go huge" autoFocus onClick={onClose}>What's next?</button>
      {!win.override && <p className="by">Note scored {win.result.score} out of 100, {win.result.by === "gemini" ? "read by Gemini" : "checked on this device"}.</p>}
    </div>
  );
}
