import { FormEvent, useState } from "react";
import { Check as Tick, ExternalLink, Trash2 } from "lucide-react";
import Scene from "./Scene";
import Ideas from "./Ideas";
import { dayKey, daysAgo, GOALS, State, streak, Task, today, uid } from "../lib/store";

export const LENGTHS = [2, 15, 25, 50];

function greeting(name: string) {
  const h = new Date().getHours();
  return `${h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"}, ${name}.`;
}

interface Props {
  state: State;
  update: (fn: (s: State) => State) => void;
  onDrive: (task: Task) => void;
}

export default function Today({ state, update, onDrive }: Props) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [more, setMore] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);

  const day = today(state);
  const run = streak(state);
  const allDone = GOALS.every((g) => day.claimed.includes(g.id));

  const make = (): Task | null => {
    if (!title.trim()) { setError("Type what you're working on first."); return null; }
    const url = link.trim();
    const task = { id: uid(), title: title.trim(), note: note.trim(), link: url && !/^https?:\/\//i.test(url) ? `https://${url}` : url, minutes };
    setTitle(""); setNote(""); setLink(""); setMore(false); setError("");
    return task;
  };
  const start = (e: FormEvent) => { e.preventDefault(); const t = make(); if (t) onDrive(t); };
  const later = () => { const t = make(); if (t) update((s) => ({ ...s, tasks: [t, ...s.tasks] })); };

  return (
    <>
      <Scene className="hero" progress={0.12} mood={typing ? "listening" : allDone ? "happy" : "smile"} look={state.look} follow horizon={0.74} phoneHorizon={0.4} centre={0.77}>
        <form className="composer" onSubmit={start}>
          <h1><span>{greeting(state.name)}</span> What's the one thing?</h1>
          <div className="card">
            <input
              className="big" aria-label="What are you working on?" placeholder="Finish the demo video" value={title} maxLength={120}
              onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
              onChange={(e) => { setTitle(e.target.value); setError(""); }}
            />
            {more && (
              <div className="more">
                <label>What does done look like?<textarea rows={2} value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} /></label>
                <label>Link to open when you start<input value={link} inputMode="url" placeholder="docs.google.com" onChange={(e) => setLink(e.target.value)} /></label>
              </div>
            )}
            <div className="row">
              <fieldset className="lengths">
                <legend className="sr">How long</legend>
                {LENGTHS.map((m) => (
                  <label key={m}><input type="radio" name="len" checked={minutes === m} onChange={() => setMinutes(m)} /><span>{m} min</span></label>
                ))}
              </fieldset>
              <button className="go">Start driving</button>
            </div>
          </div>
          <p className="error" role="alert">{error}</p>
          <div className="links">
            <button type="button" className="plain" onClick={later}>Save for later</button>
            <button type="button" className="plain" onClick={() => setMore(!more)} aria-expanded={more}>{more ? "Hide details" : "Add details"}</button>
            <button type="button" className="plain" onClick={() => setAsking(true)}>Give me an idea</button>
          </div>
        </form>
      </Scene>

      <div className="page two">
        <section>
          <h2>Up next</h2>
          {state.tasks.length === 0 ? (
            <p className="empty">Nothing waiting. Anything you save for later shows up here.</p>
          ) : (
            <ul className="tasks">
              {state.tasks.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.title}</strong>
                    {t.note && <p>{t.note}</p>}
                    {t.link && <a href={t.link} target="_blank" rel="noreferrer">{t.link.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)} <ExternalLink size={14} /></a>}
                  </div>
                  <span className="mins">{t.minutes} min</span>
                  <button className="icon" aria-label={`Delete ${t.title}`} onClick={() => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }))}><Trash2 size={18} /></button>
                  <button className="soft" onClick={() => onDrive(t)}>Start</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside>
          <h2>Today</h2>
          <ul className="goals">
            {GOALS.map((g) => {
              const done = day.claimed.includes(g.id);
              const part = Math.min(1, g.value(day) / g.target);
              return (
                <li key={g.id} className={done ? "done" : ""}>
                  <span className="ring" style={{ "--p": done ? 1 : part } as React.CSSProperties}>{done && <Tick size={15} strokeWidth={3.5} />}</span>
                  <span>{g.label}</span>
                  <b>+{g.points}</b>
                </li>
              );
            })}
          </ul>
          <h2>{run === 0 ? "Start a streak" : `${run} ${run === 1 ? "day" : "days"} in a row`}</h2>
          <ol className="week" aria-label="Last seven days">
            {[6, 5, 4, 3, 2, 1, 0].map((i) => {
              const d = daysAgo(i);
              const lit = (state.days[dayKey(d)]?.finished ?? 0) > 0;
              const name = d.toLocaleDateString(undefined, { weekday: "short" });
              return <li key={i} className={lit ? "lit" : ""} aria-label={`${name}: ${lit ? "finished something" : "nothing finished"}`}><span />{name}</li>;
            })}
          </ol>
        </aside>
      </div>
      {asking && (
        <Ideas
          state={state} update={update} onClose={() => setAsking(false)}
          onPick={(i) => { setTitle(i.title); setNote(i.note); setMore(!!i.note); setMinutes(LENGTHS.reduce((a, b) => (Math.abs(b - i.minutes) < Math.abs(a - i.minutes) ? b : a))); setAsking(false); }}
        />
      )}
    </>
  );
}
