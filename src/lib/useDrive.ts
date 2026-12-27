import { useCallback, useEffect, useState } from "react";
import { Drive, State } from "./store";
import { chimeCheck, chimeDone } from "./sound";

export const ANSWER_MS = 60_000; // time to answer "Still with me?"
const ASLEEP_MS = 5 * 60_000; // no heartbeat this long means the computer slept

const firstCheck = (target: number) => (target <= 5 * 60_000 ? target * 0.45 : (6 + Math.random() * 3) * 60_000);

export const driven = (d: Drive, now = Date.now()) =>
  Math.min(d.target, d.banked + (d.since ? (d.checkAt ?? now) - d.since : 0));

export function startDrive(taskId: string, minutes: number): Drive {
  const now = Date.now();
  const target = minutes * 60_000;
  return { taskId, target, banked: 0, since: now, seen: now, nextCheck: firstCheck(target), checkAt: null, missed: false, phase: "driving" };
}

/** One step of the timer. Works from the clock, so a slowed-down background tab stays accurate. */
export function step(d: Drive, now: number): Drive {
  if (d.phase !== "driving" || !d.since) return d;
  if (now - d.seen > ASLEEP_MS) {
    return { ...d, banked: driven(d, Math.max(d.seen, d.since)), since: null, checkAt: null, seen: now, missed: true };
  }
  if (d.checkAt) {
    if (now - d.checkAt > ANSWER_MS) return { ...d, banked: driven(d), since: null, checkAt: null, seen: now, missed: true };
    return { ...d, seen: now };
  }
  const done = driven(d, now);
  if (done >= d.target) return { ...d, banked: d.target, since: null, seen: now, phase: "finish" };
  if (done >= d.nextCheck && d.target - done > 15_000) return { ...d, checkAt: now, seen: now };
  return { ...d, seen: now };
}

export function useDrive(state: State | null, update: (fn: (s: State) => State) => void) {
  const [, tick] = useState(0);
  const drive = state?.drive ?? null;
  const running = !!drive?.since && drive.phase === "driving";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      update((s) => (s.drive ? { ...s, drive: step(s.drive, Date.now()) } : s));
      tick((n) => n + 1);
    }, 500);
    return () => clearInterval(id);
  }, [running, update]);

  const checking = !!drive?.checkAt;
  useEffect(() => {
    if (!checking) return;
    chimeCheck();
    const again = setInterval(chimeCheck, 15_000);
    return () => clearInterval(again);
  }, [checking]);

  const finished = drive?.phase === "finish";
  const reached = finished && drive.banked >= drive.target;
  useEffect(() => {
    if (reached) chimeDone();
  }, [reached]);

  // The tab title is what you see while working somewhere else.
  const left = drive ? Math.ceil((drive.target - driven(drive)) / 1000) : 0;
  useEffect(() => {
    document.title = !drive
      ? "Moticon"
      : checking
        ? "Still with me? Moticon"
        : finished
          ? "Sunset! Moticon"
          : `${clock(left)} ${drive.since ? "to sunset" : "paused"}`;
  }, [left, checking, finished, drive]);

  const change = useCallback(
    (fn: (d: Drive) => Drive) => update((s) => (s.drive ? { ...s, drive: fn(s.drive) } : s)),
    [update],
  );

  return {
    pause: () => change((d) => ({ ...d, banked: driven(d), since: null, checkAt: null, missed: false })),
    resume: () => change((d) => ({ ...d, since: Date.now(), seen: Date.now(), checkAt: null, missed: false })),
    imHere: () =>
      change((d) => {
        const banked = driven(d);
        return { ...d, banked, since: Date.now(), seen: Date.now(), checkAt: null, nextCheck: banked + (6 + Math.random() * 4) * 60_000 };
      }),
    finish: () => change((d) => ({ ...d, banked: driven(d), since: null, checkAt: null, phase: "finish" })),
    back: () => change((d) => ({ ...d, phase: "driving" })),
  };
}

export function clock(sec: number): string {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
