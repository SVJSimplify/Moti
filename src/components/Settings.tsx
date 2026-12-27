import { useRef, useState } from "react";
import Dialog from "./Dialog";
import { dayKey, parseBackup, State } from "../lib/store";

interface Props { state: State; update: (fn: (s: State) => State) => void; onReset: () => void; onClose: () => void }

export default function Settings({ state, update, onReset, onClose }: Props) {
  const [name, setName] = useState(state.name);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const backup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
    a.download = `moticon-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg("Backup saved to your downloads.");
  };
  const restore = async (f?: File) => {
    if (!f) return;
    const s = parseBackup(await f.text());
    if (!s) return setMsg("That file isn't a Moticon backup.");
    update(() => s);
    setName(s.name);
    setMsg(`Welcome back, ${s.name}. Your backup is restored.`);
  };

  return (
    <Dialog title="Settings" onClose={onClose}>
      <label htmlFor="rename">Your name</label>
      <div className="join">
        <input id="rename" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        <button className="go" disabled={!name.trim() || name.trim() === state.name} onClick={() => { update((s) => ({ ...s, name: name.trim() })); setMsg("Name saved."); }}>Save name</button>
      </div>
      <p className="hint">Everything stays in this browser. Save a backup before you switch devices.</p>
      <div className="buttons">
        <button className="soft" onClick={backup}>Save a backup</button>
        <button className="soft" onClick={() => file.current?.click()}>Restore a backup</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
      </div>
      <p className="hint" role="status">{msg}</p>
      {sure ? (
        <div className="buttons"><button className="danger" onClick={onReset}>Erase everything</button><button className="soft" onClick={() => setSure(false)}>Keep it</button></div>
      ) : (
        <button className="plain" onClick={() => setSure(true)}>Start over</button>
      )}
    </Dialog>
  );
}
