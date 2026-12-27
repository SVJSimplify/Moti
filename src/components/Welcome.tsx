import { FormEvent, useRef, useState } from "react";
import Scene from "./Scene";
import Wordmark from "./Wordmark";
import { newState, parseBackup, State } from "../lib/store";

export default function Welcome({ onStart }: { onStart: (s: State) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Type a name first. A nickname is fine.");
    onStart(newState(name.trim()));
  };
  const restore = async (f?: File) => {
    if (!f) return;
    const s = parseBackup(await f.text());
    if (s) onStart(s);
    else setError("That file isn't a Moticon backup. Pick the .json file you saved from settings.");
  };

  return (
    <Scene className="full welcome" progress={0.08} mood={name ? "happy" : "smile"} look="awake" follow horizon={0.66} phoneHorizon={0.42} centre={0.72}>
      <div className="top"><Wordmark /></div>
      <form className="hello" onSubmit={submit}>
        <h1>Pick one thing. Stay with it till sunset.</h1>
        <p>Your focus time is a drive. The sun goes down as the minutes pass, and it notices if you wander off.</p>
        <label htmlFor="name">What should I call you?</label>
        <div className="join">
          <input id="name" value={name} maxLength={24} autoComplete="given-name" onChange={(e) => { setName(e.target.value); setError(""); }} />
          <button className="go">Start</button>
        </div>
        <p className="error" role="alert">{error}</p>
        <button type="button" className="plain" onClick={() => file.current?.click()}>Restore from a backup</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
      </form>
    </Scene>
  );
}
