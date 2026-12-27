import Face from "./Face";
import { dayKey, State } from "../lib/store";

// Pace bots: each covers a steady number of points a day. They reset on Monday, like you do.
const BOTS = [
  { name: "Snooze bot", look: "dozy", perDay: 8 },
  { name: "Steady bot", look: "warm", perDay: 25 },
  { name: "Quick bot", look: "bright", perDay: 45 },
  { name: "Marathon bot", look: "glowing", perDay: 80 },
];

export default function Race({ state }: { state: State }) {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const gone = (now.getTime() - monday.getTime()) / 86_400_000;
  let mine = 0;
  for (let i = 0; i <= gone; i++) {
    mine += state.days[dayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))]?.points ?? 0;
  }

  const lanes = [
    ...BOTS.map((b) => ({ name: b.name, look: b.look, points: Math.floor(b.perDay * gone), me: false })),
    { name: state.name, look: state.look, points: mine, me: true },
  ].sort((a, b) => b.points - a.points || Number(b.me) - Number(a.me));
  const place = lanes.findIndex((l) => l.me);
  const ahead = lanes[place - 1];
  const finish = 7 * BOTS[BOTS.length - 1].perDay;
  const scale = Math.max(finish, lanes[0].points);
  const left = Math.ceil(7 - gone);

  return (
    <div className="page race">
      <h1>{ahead ? `${ahead.points - mine + 1} points to pass ${ahead.name}.` : "You're leading the week."}</h1>
      <p>Points you earn from Monday to Sunday. {left} {left === 1 ? "day" : "days"} left, counting today. The bots are pacers, not real people.</p>
      <ol className="lanes">
        {lanes.map((l) => (
          <li key={l.name + l.me} className={l.me ? "mine" : ""}>
            <span className="who">{l.name}</span>
            <div className="lane"><div className="runner" style={{ left: `${Math.min(1, l.points / scale) * 100}%` }}><Face look={l.look} mood={l.me ? "happy" : "smile"} /></div></div>
            <b>{l.points}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
