import { DailyTask, Task, UserStats } from "../types";

/**
 * Generates the default set of daily accountability challenges for a given date.
 */
export function generateDailyTasks(dateStr: string): DailyTask[] {
  // Generate slightly dynamic details depending on the day of week to make it engaging
  const dateObj = new Date(dateStr);
  const dayOfWeek = dateObj.getDay(); // 0 is Sunday, 6 is Saturday

  const focusTargets = [5, 10, 15, 20, 10, 12, 15];
  const targetFocus = focusTargets[dayOfWeek] || 10;

  return [
    {
      id: `daily-focus-${dateStr}`,
      title: "Tactile Focus Surge",
      description: `Compile a minimum of ${targetFocus} total focus minutes inside an active focus chamber today.`,
      expReward: 150 + (targetFocus * 5),
      rpReward: 10 + Math.ceil(targetFocus / 2),
      completed: false,
      progress: 0,
      target: targetFocus,
      type: "focus_minutes"
    },
    {
      id: `daily-complete-${dateStr}`,
      title: "Integrity Calibration",
      description: "Successfully complete at least 1 active workspace blueprint and bypass the audit model.",
      expReward: 200,
      rpReward: 15,
      completed: false,
      progress: 0,
      target: 1,
      type: "complete_count"
    },
    {
      id: `daily-rating-${dateStr}`,
      title: "Exemplary Quality Index",
      description: "Achieve an audit score above 80 points with highly detailed, sincere, and human-verified proof.",
      expReward: 300,
      rpReward: 25,
      completed: false,
      progress: 0,
      target: 1,
      type: "high_rating"
    }
  ];
}

/**
 * Checks if a stats sequence has daily tasks that belong to today; if not, refreshes them.
 */
export function ensureDailyTasks(stats: UserStats): UserStats {
  const todayStr = new Date().toISOString().split("T")[0];
  
  if (!stats.dailyTasks || stats.dailyTasks.length === 0 || stats.lastActiveDate !== todayStr) {
    const refreshedTasks = generateDailyTasks(todayStr);
    return {
      ...stats,
      lastActiveDate: todayStr,
      dailyTasks: refreshedTasks
    };
  }
  return stats;
}

/**
 * Triggered on stats updates to increase active daily tasks indicators
 */
export function updateDailyTaskProgress(
  tasks: DailyTask[],
  updateType: DailyTask["type"],
  incrementValue: number
): { updatedTasks: DailyTask[]; rewards: { exp: number; rp: number; completedTitles: string[] } } {
  let expGained = 0;
  let rpGained = 0;
  const completedTitles: string[] = [];

  const updatedTasks = tasks.map((t) => {
    if (t.type !== updateType || t.completed) return t;

    let newProgress = t.progress;
    if (updateType === "high_rating" || updateType === "pass_check") {
      newProgress = Math.max(t.progress, incrementValue);
    } else {
      newProgress = t.progress + incrementValue;
    }

    const completed = newProgress >= t.target;
    if (completed && !t.completed) {
      expGained += t.expReward;
      rpGained += t.rpReward;
      completedTitles.push(t.title);
    }

    return {
      ...t,
      progress: Math.min(newProgress, t.target),
      completed
    };
  });

  return {
    updatedTasks,
    rewards: { exp: expGained, rp: rpGained, completedTitles }
  };
}
