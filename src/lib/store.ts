import { Check } from "./coach";
import { readOldMoti, OldBackup } from "./legacy";

export interface Task {
  id: string;
  title: string;
  note: string;
  link: string;
  minutes: number;
}
export interface LogEntry {
  id: string;
  title: string;
  wrote: string;
  minutes: number;
  points: number;
  score: number;
  at: number;
}
export interface Day {
  minutes: number;
  finished: number;
  best: number;
  points: number;
  claimed: string[];
}
export interface Drive {
  taskId: string;
  target: number; // ms
  banked: number; // ms driven before `since`
  since: number | null; // null while paused
  seen: number; // last heartbeat, so a closed tab doesn't count as focus
  nextCheck: number; // ms of driving
  checkAt: number | null; // when the "still with me?" appeared
  missed: boolean;
  phase: "driving" | "finish";
}
export interface State {
  v: 1;
  name: string;
  goal: string;
  look: string;
  points: number;
  tasks: Task[];
  log: LogEntry[];
  days: Record<string, Day>;
  drive: Drive | null;
}

export const LOOKS = [
  { id: "dozy", name: "Dozy", at: 0 },
  { id: "awake", name: "Awake", at: 30 },
  { id: "warm", name: "Warm", at: 120 },
  { id: "bright", name: "Bright", at: 300 },
  { id: "glowing", name: "Glowing", at: 700 },
  { id: "blazing", name: "Blazing", at: 1500 },
] as const;

export const GOALS = [
  { id: "minutes", label: "Focus for 20 minutes", points: 10, target: 20, value: (d: Day) => d.minutes },
  { id: "finish", label: "Finish one thing", points: 15, target: 1, value: (d: Day) => d.finished },
  { id: "clear", label: "Write a note that scores 80", points: 15, target: 80, value: (d: Day) => d.best },
];

const KEY = "moticon";
const EMPTY_DAY: Day = { minutes: 0, finished: 0, best: 0, points: 0, claimed: [] };

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Local calendar day. The old app used UTC, so in India the day changed at 5:30 am. */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function daysAgo(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}
export const today = (s: State): Day => s.days[dayKey()] ?? EMPTY_DAY;

export const rankOf = (points: number) => [...LOOKS].reverse().find((l) => points >= l.at)!;
export const nextRank = (points: number) => LOOKS.find((l) => points < l.at) ?? null;

export function streak(s: State): number {
  let n = 0;
  // Today only adds to the streak; it can't break it until it's over.
  for (let i = 0; ; i++) {
    const done = (s.days[dayKey(daysAgo(i))]?.finished ?? 0) > 0;
    if (done) n++;
    else if (i > 0) return n;
  }
}

export const newState = (name: string): State => ({
  v: 1, name, goal: "", look: "dozy", points: 0, tasks: [], log: [], days: {}, drive: null,
});

function fromOldMoti(old: OldBackup): State {
  const s = newState(old.session?.name?.trim() || "You");
  s.goal = old.session?.goals ?? "";
  s.points = Math.max(0, Math.round(old.stats?.rankPoints ?? 0));
  s.look = rankOf(s.points).id;
  s.tasks = (old.tasks ?? [])
    .filter((t) => t.status !== "completed" && !String(t.id).startsWith("default-"))
    .map((t) => ({ id: uid(), title: t.title, note: t.description ?? "", link: t.workstationUrl ?? "", minutes: 25 }));
  return s;
}

export function parseBackup(text: string): State | null {
  try {
    const data = JSON.parse(text);
    if (data?.v === 1 && typeof data.name === "string" && Array.isArray(data.tasks) && Array.isArray(data.log)) {
      return { ...newState(data.name), ...data, drive: null };
    }
    if (data?.session?.name) return fromOldMoti(data);
  } catch { /* not JSON */ }
  return null;
}

export function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.drive?.since) {
        // Tab was closed mid-drive: keep the time up to the last heartbeat and wait, paused.
        s.drive = { ...s.drive, banked: s.drive.banked + Math.max(0, s.drive.seen - s.drive.since), since: null, checkAt: null };
      }
      return s;
    }
    const old = readOldMoti();
    return old ? fromOldMoti(old) : null;
  } catch {
    return null;
  }
}

export function save(s: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch { /* storage full or blocked: keep running in memory */ }
}
export function wipe() {
  try {
    localStorage.removeItem(KEY);
    Object.keys(localStorage).filter((k) => k.startsWith("velocity_")).forEach((k) => localStorage.removeItem(k));
  } catch { /* nothing stored */ }
}

export interface Earned {
  lines: { label: string; points: number }[];
  total: number;
  unlocked: (typeof LOOKS)[number] | null;
}

function addToDay(s: State, change: Partial<Pick<Day, "minutes" | "finished" | "best">>, base: { label: string; points: number }[]) {
  const key = dayKey();
  const day = { ...(s.days[key] ?? EMPTY_DAY) };
  day.minutes += change.minutes ?? 0;
  day.finished += change.finished ?? 0;
  day.best = Math.max(day.best, change.best ?? 0);

  const lines = [...base];
  for (const g of GOALS) {
    if (!day.claimed.includes(g.id) && g.value(day) >= g.target) {
      day.claimed = [...day.claimed, g.id];
      lines.push({ label: g.label, points: g.points });
    }
  }
  const total = lines.reduce((sum, l) => sum + l.points, 0);
  day.points += total;

  const before = rankOf(s.points);
  const after = rankOf(s.points + total);
  const unlocked = after.id === before.id ? null : after;
  const next: State = {
    ...s,
    points: s.points + total,
    look: unlocked && s.look === before.id ? unlocked.id : s.look,
    days: { ...s.days, [key]: day },
  };
  return { next, earned: { lines, total, unlocked } as Earned };
}

export function finishTask(s: State, task: Task, minutes: number, wrote: string, result: Check, override = false) {
  const rate = override ? 0.5 : result.score >= 80 ? 1.25 : 1;
  const pts = Math.max(1, Math.round(minutes * rate));
  const label = `${minutes} ${minutes === 1 ? "minute" : "minutes"} of focus${rate > 1 ? ", with a clear note" : ""}`;
  const { next, earned } = addToDay(s, { minutes, finished: 1, best: override ? 0 : result.score }, [{ label, points: pts }]);
  const entry: LogEntry = {
    id: uid(), title: task.title, wrote: wrote.trim(), minutes, points: earned.total, score: override ? 0 : result.score, at: Date.now(),
  };
  return {
    state: { ...next, drive: null, tasks: next.tasks.filter((t) => t.id !== task.id), log: [entry, ...next.log].slice(0, 300) },
    earned,
  };
}

/** Stopping early keeps the minutes and leaves the task on the list. */
export function leaveDrive(s: State, minutes: number): State {
  if (minutes < 1) return { ...s, drive: null };
  const { next } = addToDay(s, { minutes }, [{ label: "focus", points: minutes }]);
  return { ...next, drive: null };
}
