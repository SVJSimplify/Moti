import { useCallback, useEffect, useState } from "react";
import { Flag, Sun, TrendingUp } from "lucide-react";
import Welcome from "./components/Welcome";
import Today from "./components/Today";
import DriveRoom from "./components/DriveRoom";
import { Finish, Win, Won } from "./components/Finish";
import Progress from "./components/Progress";
import Race from "./components/Race";
import Settings from "./components/Settings";
import Wordmark from "./components/Wordmark";
import { finishTask, leaveDrive, load, save, State, Task, wipe } from "./lib/store";
import { driven, startDrive, useDrive } from "./lib/useDrive";

const TABS = [
  { id: "today", label: "Today", Icon: Sun },
  { id: "progress", label: "Progress", Icon: TrendingUp },
  { id: "race", label: "Race", Icon: Flag },
] as const;

export default function App() {
  const [state, setState] = useState<State | null>(load);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("today");
  const [win, setWin] = useState<Win | null>(null);
  const [settings, setSettings] = useState(false);

  const update = useCallback((fn: (s: State) => State) => setState((s) => (s ? fn(s) : s)), []);
  useEffect(() => { if (state) save(state); }, [state]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab, !!state?.drive, win]);

  const actions = useDrive(state, update);

  if (!state) return <Welcome onStart={setState} />;
  if (win) return <Won win={win} look={state.look} onClose={() => { setWin(null); setTab("today"); }} />;

  const { drive } = state;
  const task = drive && state.tasks.find((t) => t.id === drive.taskId);
  if (drive && task) {
    if (drive.phase === "finish") {
      const minutes = Math.max(1, Math.round(drive.banked / 60_000));
      return (
        <Finish
          drive={drive} task={task} look={state.look} minutes={minutes} onBack={() => { actions.back(); actions.resume(); }}
          onDone={(wrote, result, override = false) => {
            const { state: next, earned } = finishTask(state, task, minutes, wrote, result, override);
            setState(next);
            setWin({ task, result, earned, points: next.points, override });
          }}
        />
      );
    }
    return <DriveRoom drive={drive} task={task} look={state.look} actions={actions} onLeave={() => update((s) => leaveDrive(s, s.drive ? Math.floor(driven(s.drive) / 60_000) : 0))} />;
  }

  const go = (t: Task) => {
    update((s) => ({ ...s, tasks: s.tasks.some((x) => x.id === t.id) ? s.tasks : [t, ...s.tasks], drive: startDrive(t.id, t.minutes) }));
    if (t.link) window.open(t.link, "_blank", "noopener");
  };

  return (
    <div className={`shell on-${tab}`}>
      <header className="top">
        <Wordmark />
        <nav aria-label="Main">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}><Icon size={20} />{label}</button>
          ))}
        </nav>
        <button className="me" onClick={() => setSettings(true)} aria-label={`Settings for ${state.name}`}>{state.name}<b>{state.points}</b></button>
      </header>
      <main>
        {tab === "today" && <Today state={state} update={update} onDrive={go} />}
        {tab === "progress" && <Progress state={state} update={update} />}
        {tab === "race" && <Race state={state} />}
      </main>
      {settings && <Settings state={state} update={update} onClose={() => setSettings(false)} onReset={() => { wipe(); setSettings(false); setTab("today"); setState(null); }} />}
    </div>
  );
}
