import Face from "./Face";
import { dayKey, daysAgo, LOOKS, nextRank, rankOf, State } from "../lib/store";

export default function Progress({ state, update }: { state: State; update: (fn: (s: State) => State) => void }) {
  const rank = rankOf(state.points);
  const next = nextRank(state.points);
  const part = next ? (state.points - rank.at) / (next.at - rank.at) : 1;
  const week = [6, 5, 4, 3, 2, 1, 0].map((i) => ({ d: daysAgo(i), m: state.days[dayKey(daysAgo(i))]?.minutes ?? 0 }));
  const top = Math.max(30, ...week.map((x) => x.m));
  const total = week.reduce((a, x) => a + x.m, 0);

  return (
    <div className="page progress">
      <section className="rank">
        <Face look={state.look} mood="happy" follow />
        <div>
          <h1>You're {rank.name}, with {state.points} {state.points === 1 ? "point" : "points"}.</h1>
          <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} aria-label="Progress to the next look"><i style={{ width: `${part * 100}%` }} /></div>
          <p>{next ? `${next.at - state.points} more to unlock ${next.name}.` : "Every look is yours."}</p>
        </div>
      </section>

      <section>
        <h2>Your looks</h2>
        <div className="looks">
          {LOOKS.map((l) => {
            const open = state.points >= l.at;
            return (
              <button key={l.id} disabled={!open} aria-pressed={state.look === l.id} onClick={() => update((s) => ({ ...s, look: l.id }))}>
                <Face look={l.id} mood={open ? "smile" : "sleepy"} />
                <strong>{l.name}</strong>
                <span>{open ? (state.look === l.id ? "Wearing" : "Wear it") : `${l.at} points`}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="two">
        <section>
          <h2>What you finished</h2>
          {state.log.length === 0 ? <p className="empty">Your first finished drive lands here, with what you wrote about it.</p> : (
            <ul className="log">
              {state.log.map((l) => (
                <li key={l.id}>
                  <div><strong>{l.title}</strong><p>{l.wrote}</p></div>
                  <span>{new Date(l.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}, {l.minutes} min</span>
                  <b>+{l.points}</b>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside>
          <h2>{total} {total === 1 ? "minute" : "minutes"} this week</h2>
          <div className="chart">
            {week.map((x, i) => (
              <div key={i} aria-label={`${x.d.toLocaleDateString(undefined, { weekday: "long" })}: ${x.m} minutes`}>
                <b>{x.m || ""}</b><i style={{ height: `${(x.m / top) * 100}%` }} /><span aria-hidden="true">{x.d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
