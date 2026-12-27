import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import Scene from "./Scene";
import Sound from "./Sound";
import { Mood } from "./Face";
import { Drive, Task } from "../lib/store";
import { ANSWER_MS, clock, driven } from "../lib/useDrive";

interface Props {
  drive: Drive;
  task: Task;
  look: string;
  actions: { pause: () => void; resume: () => void; imHere: () => void; finish: () => void };
  onLeave: () => void;
}

export default function DriveRoom({ drive, task, look, actions, onLeave }: Props) {
  const [, redraw] = useState(0);
  useEffect(() => {
    const id = setInterval(() => redraw((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);

  const done = driven(drive);
  const left = Math.ceil((drive.target - done) / 1000);
  const asking = drive.checkAt !== null;
  const paused = drive.since === null;
  const mood: Mood = asking ? "surprised" : paused ? "sleepy" : "focused";
  const minutes = Math.floor(done / 60_000);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("button, input, a, iframe")) return;
      e.preventDefault();
      if (asking) actions.imHere();
      else if (paused) actions.resume();
      else actions.pause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Scene className="full drive" progress={done / drive.target} moving={!paused && !asking} mood={mood} look={look} horizon={0.6} quiet>
      <div className="dash">
        <div>
          <p className="time" role="timer">{clock(left)}</p>
          <p className="until">{asking ? "Holding your time" : paused ? "Paused" : "to sunset"}</p>
          <h1>{task.title}</h1>
          {task.note && <p className="note">{task.note}</p>}
          {task.link && <a href={task.link} target="_blank" rel="noreferrer">Open your link</a>}
        </div>
        <Sound />
      </div>

      <div className="wheel" aria-live="polite">
        {asking ? (
          <>
            <p className="ask">Still with me?</p>
            <button className="go huge" autoFocus onClick={actions.imHere}>I'm here</button>
            <p>I'll pull over in {Math.max(0, Math.ceil((ANSWER_MS - (Date.now() - drive.checkAt!)) / 1000))} seconds. You won't lose any points.</p>
          </>
        ) : (
          <>
            {paused && <p>{drive.missed ? "I pulled over when you went quiet. Your time is safe." : "Engine off. Your time is safe."}</p>}
            <div className="buttons">
              <button className={paused ? "go huge" : "glass"} onClick={paused ? actions.resume : actions.pause}>
                {paused ? <><Play size={20} fill="currentColor" /> Keep driving</> : <><Pause size={20} fill="currentColor" /> Pause</>}
              </button>
              <button className={paused ? "glass" : "go huge"} onClick={actions.finish}>I finished it</button>
            </div>
            <button className="plain" onClick={onLeave}>{minutes > 0 ? `Stop here and keep ${minutes} ${minutes === 1 ? "minute" : "minutes"}` : "Go back"}</button>
          </>
        )}
      </div>
    </Scene>
  );
}
