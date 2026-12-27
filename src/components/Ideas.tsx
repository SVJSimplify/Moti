import { FormEvent, useState } from "react";
import Dialog from "./Dialog";
import { ideas } from "../lib/api";
import { Idea } from "../lib/coach";
import { State } from "../lib/store";

interface Props { state: State; update: (fn: (s: State) => State) => void; onPick: (i: Idea) => void; onClose: () => void }

export default function Ideas({ state, update, onPick, onClose }: Props) {
  const [goal, setGoal] = useState(state.goal);
  const [list, setList] = useState<Idea[] | null>(null);
  const [busy, setBusy] = useState(false);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    update((s) => ({ ...s, goal: goal.trim() }));
    setList(await ideas(goal.trim(), [...state.tasks, ...state.log].slice(0, 10).map((t) => t.title)));
    setBusy(false);
  };

  return (
    <Dialog title="Give me an idea" onClose={onClose}>
      <form onSubmit={ask}>
        <label htmlFor="goal">What are you working towards?</label>
        <div className="join">
          <input id="goal" value={goal} maxLength={200} placeholder="Shipping my app, passing maths" onChange={(e) => setGoal(e.target.value)} />
          <button className="go" disabled={busy}>{busy ? "Thinking" : "Suggest"}</button>
        </div>
      </form>
      {list && (
        <ul className="ideas">
          {list.map((i) => (
            <li key={i.title}>
              <button onClick={() => onPick(i)}><strong>{i.title}</strong><span>{i.note}</span><em>{i.minutes} min</em></button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
