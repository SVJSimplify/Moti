import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, 
  Award, 
  Sliders, 
  History, 
  ShieldAlert, 
  Grid, 
  Sparkles, 
  Activity, 
  TrendingUp, 
  Info,
  Clock,
  ArrowRight,
  User,
  Power,
  RotateCcw,
  Database,
  Download,
  Upload,
  RefreshCw,
  Users,
  Search
} from "lucide-react";
import { 
  Rank, 
  Task, 
  TaskCategory, 
  TaskDifficulty, 
  UserStats, 
  HistoryEvent,
  UserSession,
  Bloodline
} from "./types";
import StatsDashboard from "./components/StatsDashboard";
import TaskCard from "./components/TaskCard";
import CreateTaskModal from "./components/CreateTaskModal";
import RankHistoryChart from "./components/RankHistoryChart";
import FocusMonitor from "./components/FocusMonitor";
import SignupGate from "./components/SignupGate";
import SpotifyPlayer from "./components/SpotifyPlayer";
import { calculateBlueprintIntegrity, checkOfflineProofValidation } from "./lib/integrity";
import { getLeaderboardData, simulateCompetitorUpdates } from "./lib/leaderboard";
import { ensureDailyTasks, updateDailyTaskProgress, generateDailyTasks } from "./lib/daily";
import { LeaderboardPlayer, DailyTask } from "./types";
import { getBloodlines, updateCurrentUserInClans, createBloodline as createClanFn, joinBloodline as joinClanFn, inviteSimulatedMemberToClan as recruitMemberFn } from "./lib/bloodlines";
import BloodlinesClanPortal from "./components/BloodlinesClanPortal";
import AISuggestions from "./components/AISuggestions";
import { getSecureItem, setSecureItem } from "./lib/secureStorage";

// Precise defaults for premium appearance on first boot
const DEFAULT_TASKS: Task[] = [
  {
    id: "default-1",
    title: "Implement Secure OAuth Session Validation",
    description: "Write backend authorization guard logic to prevent token poisoning and audit session integrity.",
    category: "work",
    difficulty: "hard",
    dateCreated: new Date().toISOString(),
    status: "unstarted"
  },
  {
    id: "default-2",
    title: "Interval Calibrations & High Threshold Stamina",
    description: "Perform 4x4 aerobic breathing and high intensity cardiovascular output simulation on treadmill.",
    category: "fitness",
    difficulty: "medium",
    dateCreated: new Date().toISOString(),
    status: "unstarted"
  },
  {
    id: "default-3",
    title: "Gemini Model 3.5 Integration Document Audit",
    description: "Audit response mimeTypes schemas and function calling specifications for active agent pipelines.",
    category: "learning",
    difficulty: "easy",
    dateCreated: new Date().toISOString(),
    status: "unstarted"
  }
];

const DEFAULT_STATS: UserStats = {
  level: 1,
  exp: 0,
  expNeeded: 1000,
  rank: Rank.SLATE,
  rankPoints: 40,
  dailyStreak: 1,
  lastActiveDate: new Date().toISOString().split("T")[0],
  totalCompletedTasks: 0,
  totalFocusMinutes: 0,
  lastDecayCheckTime: Date.now()
};

const DEFAULT_HISTORY: HistoryEvent[] = [
  {
    id: "h-init",
    timestamp: new Date().toISOString(),
    type: "rank_change",
    title: "Velocity Engine Online",
    description: "Initialized Slate core module with baseline 40 rank calibration points.",
    rankPointsDelta: 40
  }
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<UserStats>(DEFAULT_STATS);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [session, setSession] = useState<UserSession | null>(null);
  const [bloodlines, setBloodlines] = useState<Bloodline[]>(() => getBloodlines());

  // Realtime offline/online checker
  const [isOnline, setIsOnline] = useState(() => typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSystemMessage({ text: "Velocity system back ONLINE. Archiving pending updates...", type: "success" });
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSystemMessage({ text: "Velocity running in OFFLINE mode. Telemetry changes cached locally.", type: "warning" });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const [leaderboard, setLeaderboard] = useState<LeaderboardPlayer[]>([]);

  // Fetch true global database leaderboard from Supabase-backed API with fallback mapping
  useEffect(() => {
    if (!session) return;

    // Load instant offline/simulation standings first
    const localStandings = getLeaderboardData(
      session.name,
      stats.rankPoints,
      stats.rank,
      stats.dailyStreak,
      isOnline
    );
    setLeaderboard(localStandings);

    const fetchRealDbLeaderboard = async () => {
      try {
        const response = await fetch("/api/leaderboard");
        if (response.ok) {
          const list = await response.json();
          if (Array.isArray(list) && list.length > 0) {
            // Check if current user is present in Supabase listings. If not, merge active current user context
            const hasUser = list.some((p: any) => p.name.toLowerCase() === session.name.toLowerCase());
            if (hasUser) {
              setLeaderboard(list);
            } else {
              // Inject current user into results
              const userPlayer: LeaderboardPlayer = {
                name: session.name,
                rankPoints: stats.rankPoints,
                rank: stats.rank,
                isCurrentUser: true,
                avatarColor: "from-teal-400 to-emerald-400 animate-pulse",
                status: isOnline ? "ONLINE" : "OFFLINE",
                streak: stats.dailyStreak
              };
              const merged = [...list.filter((p: any) => p.name.toLowerCase() !== session.name.toLowerCase()), userPlayer];
              setLeaderboard(merged.sort((a, b) => b.rankPoints - a.rankPoints));
            }
          } else {
            // If empty (e.g., Supabase table empty or offline fallback), load local simulation data
            setLeaderboard(localStandings);
          }
        }
      } catch (err) {
        // Safe silent fallback to offline simulation
        setLeaderboard(localStandings);
      }
    };

    fetchRealDbLeaderboard();
    const interval = setInterval(fetchRealDbLeaderboard, 86400000); // Check database peers every 24 hours
    return () => clearInterval(interval);
  }, [session, stats.rankPoints, stats.rank, stats.dailyStreak, isOnline]);

  // Periodic simulated competitor advancements (kept as active mock matrix when offline/sandbox is preferred)
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => {
      simulateCompetitorUpdates(session.name);
    }, 86400000); // 1 day interval for simulator progression
    return () => clearInterval(interval);
  }, [session]);
  
  const [theme, setTheme] = useState<string>(() => {
    return localStorage.getItem("velocity_app_theme") || "slate";
  });

  const [isAutoTheme, setIsAutoTheme] = useState<boolean>(() => {
    const val = localStorage.getItem("velocity_auto_theme");
    return val !== "false";
  });

  useEffect(() => {
    localStorage.setItem("velocity_auto_theme", String(isAutoTheme));
  }, [isAutoTheme]);

  useEffect(() => {
    if (!isAutoTheme) return;
    const updateThemeByTime = () => {
      const hour = new Date().getHours();
      const targetTheme = (hour >= 18 || hour < 6) ? "midnight" : "slate";
      if (theme !== targetTheme) {
        setTheme(targetTheme);
      }
    };
    updateThemeByTime();
    const interval = setInterval(updateThemeByTime, 60000);
    return () => clearInterval(interval);
  }, [isAutoTheme, theme]);

  useEffect(() => {
    localStorage.setItem("velocity_app_theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Real-time task search and category filter states
  const [taskSearchQuery, setTaskSearchQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<TaskCategory[]>([]);

  const filteredTasks = tasks.filter((task) => {
    if (selectedCategories.length > 0 && !selectedCategories.includes(task.category)) {
      return false;
    }
    if (taskSearchQuery.trim()) {
      const q = taskSearchQuery.toLowerCase();
      const matchesTitle = task.title.toLowerCase().includes(q);
      const matchesDesc = task.description.toLowerCase().includes(q);
      return matchesTitle || matchesDesc;
    }
    return true;
  });
  
  // Tab/Navigation structure
  const [currentTab, setCurrentTab] = useState<"workspace" | "standing" | "ledger" | "bloodlines">("workspace");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // Status message alerts inside the terminal
  const [systemMessage, setSystemMessage] = useState<{ text: string; type: "info" | "warning" | "success" | "error" } | null>({
    text: "Velocity Accountability System online. Complete high-effort evidence logs to climb material ranks.",
    type: "info"
  });

  // Check if GEMINI_API_KEY bypass or fallback will occur (can be true if local fallback is forced)
  const [isBypassMode, setIsBypassMode] = useState(false);

  // Synchronize dynamic status snapshot updates to the cloud archives securely
  const syncProfileToServer = async (
    curSession: UserSession, 
    curStats: UserStats, 
    curTasks: Task[], 
    curHistory: HistoryEvent[]
  ) => {
    if (!curSession || !curSession.passcode) return;
    try {
      await fetch("/api/profiles/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: curSession.name,
          passcode: curSession.passcode,
          stats: curStats,
          tasks: curTasks,
          history: curHistory,
          goals: curSession.goals,
          age: curSession.age,
          signupTime: curSession.signupTime,
          secureToken: curSession.secureToken
        })
      });
    } catch (e) {
      // Offline fallback is expected and handled silently
    }
  };

  // Load state from localStorage on init securely with encryption
  useEffect(() => {
    try {
      let parsedSession: UserSession | null = null;
      try {
        const encryptedSession = getSecureItem<UserSession>("velocity_session");
        if (encryptedSession) {
          parsedSession = encryptedSession;
          setSession(parsedSession);
        }
      } catch (err) {
        // Fallback to legacy plaintext load if old session exists unencrypted
        const oldPlainRaw = localStorage.getItem("velocity_session");
        if (oldPlainRaw) {
          try {
            parsedSession = JSON.parse(oldPlainRaw);
            setSession(parsedSession);
            // Auto encrypt to secure block format
            setSecureItem("velocity_session", parsedSession);
          } catch (migrateErr) {}
        }
      }

      const suffix = parsedSession ? `_${parsedSession.name.trim().toLowerCase()}` : "";
      const secretKey = parsedSession?.passcode;

      // Load tasks securely
      let loadedTasks: Task[] | null = null;
      try {
        loadedTasks = getSecureItem<Task[]>(`velocity_tasks${suffix}`, secretKey) ||
                     getSecureItem<Task[]>("velocity_tasks", secretKey);
      } catch (err) {
        // Failover legacy plaintext
        const rawPlain = localStorage.getItem(`velocity_tasks${suffix}`) || localStorage.getItem("velocity_tasks");
        if (rawPlain) {
          try { loadedTasks = JSON.parse(rawPlain); } catch {}
        }
      }
      if (loadedTasks) setTasks(loadedTasks);
      else setTasks(DEFAULT_TASKS);

      // Load stats securely
      let loadedStats: UserStats | null = null;
      try {
        loadedStats = getSecureItem<UserStats>(`velocity_stats${suffix}`, secretKey) ||
                     getSecureItem<UserStats>("velocity_stats", secretKey);
      } catch (err) {
        const rawPlain = localStorage.getItem(`velocity_stats${suffix}`) || localStorage.getItem("velocity_stats");
        if (rawPlain) {
          try { loadedStats = JSON.parse(rawPlain); } catch {}
        }
      }
      if (loadedStats) {
        setStats(ensureDailyTasks(loadedStats));
      } else {
        setStats(ensureDailyTasks(DEFAULT_STATS));
      }

      // Load history securely
      let loadedHistory: HistoryEvent[] | null = null;
      try {
        loadedHistory = getSecureItem<HistoryEvent[]>(`velocity_history${suffix}`, secretKey) ||
                        getSecureItem<HistoryEvent[]>("velocity_history", secretKey);
      } catch (err) {
        const rawPlain = localStorage.getItem(`velocity_history${suffix}`) || localStorage.getItem("velocity_history");
        if (rawPlain) {
          try { loadedHistory = JSON.parse(rawPlain); } catch {}
        }
      }
      if (loadedHistory) setHistory(loadedHistory);
      else setHistory(DEFAULT_HISTORY);

    } catch (e) {
      console.warn("Could not load secure application state from localStorage. Using defaults.", e);
      setTasks(DEFAULT_TASKS);
      setStats(DEFAULT_STATS);
      setHistory(DEFAULT_HISTORY);
    }
  }, []);

  // Save states securely to local storage on changes (using password-derived lock keys)
  useEffect(() => {
    if (tasks.length > 0) {
      const secretKey = session?.passcode;
      setSecureItem("velocity_tasks", tasks, secretKey);
      if (session) {
        setSecureItem(`velocity_tasks_${session.name.trim().toLowerCase()}`, tasks, secretKey);
        syncProfileToServer(session, stats, tasks, history);
      }
    }
  }, [tasks, session]);

  useEffect(() => {
    if (stats.lastDecayCheckTime > 0) {
      const secretKey = session?.passcode;
      setSecureItem("velocity_stats", stats, secretKey);
      if (session) {
        setSecureItem(`velocity_stats_${session.name.trim().toLowerCase()}`, stats, secretKey);
        setBloodlines((prevClans) => {
          return updateCurrentUserInClans(prevClans, session.name, stats.rankPoints, stats.rank, stats.dailyStreak);
        });
        syncProfileToServer(session, stats, tasks, history);
      }
    }
  }, [stats, session]);

  useEffect(() => {
    if (history.length > 0) {
      const secretKey = session?.passcode;
      setSecureItem("velocity_history", history, secretKey);
      if (session) {
        setSecureItem(`velocity_history_${session.name.trim().toLowerCase()}`, history, secretKey);
        syncProfileToServer(session, stats, tasks, history);
      }
    }
  }, [history, session]);

  // Dynamic Rank thresholds helper
  const evaluateRankForPoints = (points: number): Rank => {
    if (points < 100) return Rank.SLATE;
    if (points < 300) return Rank.BRONZE;
    if (points < 600) return Rank.CHROMIUM;
    if (points < 1000) return Rank.TITANIUM;
    if (points < 1500) return Rank.CARBON;
    return Rank.APEX;
  };

  // Automated Inactivity Decay calculation
  const triggerInactivityCheck = (forceSimulatedDays = 0) => {
    const now = new Date();
    const currentDateStr = now.toISOString().split("T")[0];

    // Determine when was the last task action compared to current simulated time
    // If we simulate daily decay, we mock the last active date backwards by forceSimulatedDays
    let activeDateToCompare = stats.lastActiveDate;
    
    if (forceSimulatedDays > 0) {
      // Offset active date backwards in state to simulate lapse
      const offsetDate = new Date();
      offsetDate.setDate(offsetDate.getDate() - forceSimulatedDays);
      activeDateToCompare = offsetDate.toISOString().split("T")[0];
    }

    const t1 = new Date(activeDateToCompare).getTime();
    const t2 = now.getTime();
    const timeDiffMs = t2 - t1;
    const daysElapsed = Math.floor(timeDiffMs / (1000 * 60 * 60 * 24));

    if (daysElapsed >= 1 || forceSimulatedDays > 0) {
      // If client was inactive, decay rank points
      const decayLoss = 25 * (forceSimulatedDays > 0 ? forceSimulatedDays : daysElapsed);
      const newRankPoints = Math.max(0, stats.rankPoints - decayLoss);
      const targetRank = evaluateRankForPoints(newRankPoints);
      const isDemoted = targetRank !== stats.rank;

      const updatedStats: UserStats = {
        ...stats,
        rankPoints: newRankPoints,
        rank: targetRank,
        dailyStreak: Math.max(1, stats.dailyStreak - (forceSimulatedDays || daysElapsed)),
        lastActiveDate: currentDateStr,
        lastDecayCheckTime: Date.now()
      };

      // Add a ledger event
      const decayEvent: HistoryEvent = {
        id: `decay-${Date.now()}`,
        timestamp: now.toISOString(),
        type: "decay_event",
        title: isDemoted ? "AUTOMATED CORE DEMOTION" : "ACCOUNTABILITY DECAY PENALTY",
        description: `Inactive gap detected. Subtracted ${decayLoss} rank points. Streak degraded. ${
          isDemoted ? `Demoted from ${stats.rank} to ${targetRank}.` : ""
        }`,
        rankPointsDelta: -decayLoss
      };

      setStats(updatedStats);
      setHistory((prev) => [decayEvent, ...prev]);

      setSystemMessage({
        text: `Decay Alert: Subtracted ${decayLoss} rank points due to inactive days lapse. ${
          isDemoted ? `System demoted to ${targetRank}!` : ""
        }`,
        type: "error"
      });
    } else {
      setSystemMessage({
        text: "Accountability audit check completed. Active parameters are compliant. Keep executing current workspace targets.",
        type: "success"
      });
    }
  };

  // Simulated 24H gap to test promotions / demotions with decay immediately
  const handleSimulateInactivity = () => {
    // We update stats lastActiveDate manually backward to 24-hours ago and prompt checking decay.
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 2); // Set block to 2 days ago to guarantee decay lapse trigger

    setStats((prev) => {
      const modified = {
        ...prev,
        lastActiveDate: yesterday.toISOString().split("T")[0]
      };
      // Trigger audit check on the modified object
      setTimeout(() => {
        triggerInactivityCheck(2);
      }, 50);
      return modified;
    });
  };

  // Add a task blueprint
  const handleCreateTask = (
    title: string, 
    description: string, 
    category: TaskCategory, 
    difficulty: TaskDifficulty,
    workstationUrl?: string
  ) => {
    const integrity = calculateBlueprintIntegrity(title, description);
    const newTask: Task = {
      id: `task-${Date.now()}`,
      title,
      description,
      category,
      difficulty,
      dateCreated: new Date().toISOString(),
      status: "unstarted",
      qualityScore: integrity.score,
      workstationUrl
    };

    setTasks((prev) => [newTask, ...prev]);
    setSystemMessage({
      text: `Constructed task blueprint [Integrity: ${integrity.level} ${integrity.score}/100]. Reward calibration index: ${integrity.multiplier}x.`,
      type: integrity.level === "WEAK" ? "warning" : "success"
    });
  };

  const handleDeleteTask = (taskId: string) => {
    if (activeTaskId === taskId) {
      setActiveTaskId(null);
    }
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSystemMessage({
      text: "Destroyed task blueprint payload.",
      type: "info"
    });
  };

  const handleRestartTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: "unstarted", focusSession: undefined, verificationLog: undefined } : t))
    );
    setSystemMessage({
      text: "Task blueprint reset to ready level state. Active triggers re-primed.",
      type: "info"
    });
  };

  // Focus engine actions
  const incrementDailyTaskProgress = (type: DailyTask["type"], value: number) => {
    setStats((prev) => {
      const cleanStats = ensureDailyTasks(prev);
      if (!cleanStats.dailyTasks) return cleanStats;

      const { updatedTasks, rewards } = updateDailyTaskProgress(cleanStats.dailyTasks, type, value);
      
      let newExp = cleanStats.exp + rewards.exp;
      let newLevel = cleanStats.level;
      let targetExpNeeded = cleanStats.expNeeded;
      while (newExp >= targetExpNeeded) {
        newExp -= targetExpNeeded;
        newLevel += 1;
        targetExpNeeded = newLevel * 1000;
      }

      const newRp = cleanStats.rankPoints + rewards.rp;
      const newRank = evaluateRankForPoints(newRp);

      if (type === "focus_minutes") {
        cleanStats.totalFocusMinutes += value;
      }

      if (rewards.completedTitles.length > 0) {
        const timestamp = new Date().toISOString();
        const divider = rewards.completedTitles.length;
        
        setTimeout(() => {
          setSystemMessage({
            text: `Daily Calibration Unlocked: ${rewards.completedTitles.join(", ")}! Gained +${rewards.exp} EXP & +${rewards.rp} RP.`,
            type: "success"
          });

          setHistory((prevH) => {
            const addedHistory = rewards.completedTitles.map((title, idx) => ({
              id: `daily-unlocked-${Date.now()}-${idx}-${Math.random()}`,
              timestamp,
              type: "focus_session" as const,
              title: `DAILY CHALLENGE COMPLETE: ${title}`,
              description: `Completed daily calibration checklist objective: "${title}".`,
              expGained: Math.round(rewards.exp / divider),
              rankPointsDelta: Math.round(rewards.rp / divider)
            }));
            return [...addedHistory, ...prevH];
          });
        }, 50);
      }

      return {
        ...cleanStats,
        dailyTasks: updatedTasks,
        exp: newExp,
        level: newLevel,
        expNeeded: targetExpNeeded,
        rankPoints: newRp,
        rank: newRank
      };
    });
  };

  const handleCreateClan = (name: string, motto: string, focusGoal: string) => {
    if (!session) return;
    const newClan = createClanFn(
      name,
      motto,
      focusGoal,
      session.name,
      stats.rankPoints,
      stats.rank,
      stats.dailyStreak
    );
    setBloodlines(getBloodlines());
    setSystemMessage({
      text: `Bloodline Clan Channels established: "${newClan.name}" is now operational. Alignment indexes online.`,
      type: "success"
    });
  };

  const handleJoinClan = (clanId: string) => {
    if (!session) return;
    const nextList = joinClanFn(
      clanId,
      session.name,
      stats.rankPoints,
      stats.rank,
      stats.dailyStreak
    );
    setBloodlines(nextList);
    const targetClan = nextList.find((b) => b.id === clanId);
    setSystemMessage({
      text: `Tactical alignment established! Enrolled inside Bloodline: "${targetClan?.name || "Target Clan"}".`,
      type: "success"
    });
  };

  const handleRecruitPeer = (clanId: string) => {
    const nextList = recruitMemberFn(clanId);
    setBloodlines(nextList);
    const targetClan = nextList.find((b) => b.id === clanId);
    setSystemMessage({
      text: `Strategic recruitment completed: Similar-goals player peer has joined "${targetClan?.name}". Combined standings increased!`,
      type: "success"
    });
  };

  const handleStartFocus = (taskId: string) => {
    setActiveTaskId(taskId);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId 
          ? { 
              ...t, 
              status: "doing",
              focusSession: {
                startTime: new Date().toISOString(),
                lastCheckInTime: new Date().toISOString(),
                accumulatedFocusMs: 0,
                checksRequired: 0,
                checksCompleted: 0
              } 
            } 
          : t
      )
    );
    setSystemMessage({
      text: "Entering active workspace. The presence monitor is auditing focus.",
      type: "info"
    });
  };

  const handlePauseToggle = () => {
    setSystemMessage({
      text: "Focus chamber presence checking suspended. Keep browser focused to prevent lapse penalties.",
      type: "warning"
    });
  };

  const handleStopSession = (durationMinutes: number, passedChecks: number, totalChecks: number) => {
    if (!activeTaskId) return;

    // Reset task back to unstarted but record the focus minutes compiled
    setTasks((prev) =>
      prev.map((t) => (t.id === activeTaskId ? { ...t, status: "unstarted", focusSession: undefined } : t))
    );

    setActiveTaskId(null);
    incrementDailyTaskProgress("focus_minutes", durationMinutes);

    setSystemMessage({
      text: "Focus session manually self-closed. Blueprint return target to READY state.",
      type: "info"
    });
  };

  const handlePresenceFailed = () => {
    if (!activeTaskId) return;

    // Fail task, reduce stats immediately as consequence of ignoring random presence checks
    setTasks((prev) =>
      prev.map((t) => (t.id === activeTaskId ? { ...t, status: "failed" } : t))
    );

    const oldPoints = stats.rankPoints;
    const penaltyValue = 15;
    const newPoints = Math.max(0, oldPoints - penaltyValue);
    const targetRank = evaluateRankForPoints(newPoints);
    const isDemoted = targetRank !== stats.rank;

    const penaltyStats: UserStats = {
      ...stats,
      rankPoints: newPoints,
      rank: targetRank,
      dailyStreak: 1 // Break consistency loop on complete presence fail
    };

    const failedPresenceEvent: HistoryEvent = {
      id: `fail-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "check_failed",
      title: "PRESENCE VERIFICATION DISCONNECTED",
      description: `Ignored random checking scan. Focus aborted on active task. Deducted ${penaltyValue} rank points.`,
      rankPointsDelta: -penaltyValue
    };

    setStats(penaltyStats);
    setHistory((prev) => [failedPresenceEvent, ...prev]);
    setActiveTaskId(null);

    setSystemMessage({
      text: `Critical System Failure: Suspended from focus due to unacknowledged Presence Verification. Gained Rank points diminished. ${isDemoted ? `Demoted to ${targetRank}!` : ""}`,
      type: "error"
    });
  };

  // Core model audit completion hook
  const handleCompleteWithProof = async (proof: string) => {
    if (!activeTaskId) return;

    // Transition task status to verifying
    setTasks((prev) =>
      prev.map((t) => (t.id === activeTaskId ? { ...t, status: "verifying" } : t))
    );

    // Grab target active task details
    const activeTask = tasks.find((t) => t.id === activeTaskId);
    if (!activeTask) return;

    let auditResult = {
      verified: true,
      rating: 68,
      expMultiplier: 1.0,
      feedback: "Local heuristic verification engine processed evidence. Compliance rating established.",
      detectedAIGeneratorActive: false,
      aiDetectionScore: 0,
      aiReasoning: ""
    };

    let evaluatedOffline = false;

    if (isOnline) {
      try {
        // Call standard Node back-end for genuine verifying evaluation
        const res = await fetch("/api/verify-task", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taskTitle: activeTask.title,
            taskDescription: activeTask.description,
            proofDescription: proof
          })
        });

        if (res.ok) {
          const responsePayload = await res.json();
          auditResult = {
            verified: responsePayload.verified,
            rating: responsePayload.rating,
            expMultiplier: responsePayload.expMultiplier,
            feedback: responsePayload.feedback,
            detectedAIGeneratorActive: responsePayload.detectedAIGeneratorActive || false,
            aiDetectionScore: responsePayload.aiDetectionScore || 0,
            aiReasoning: responsePayload.aiReasoning || ""
          };
          if (responsePayload.bypass) {
            setIsBypassMode(true);
          }
        } else {
          // If API key is not defined on server or errors occur, use the client offline backup analyzer
          evaluatedOffline = true;
          auditResult = checkOfflineProofValidation(proof);
        }
      } catch (error) {
        console.warn("Fetch failed, evaluating offline locally instead.", error);
        evaluatedOffline = true;
        auditResult = checkOfflineProofValidation(proof);
      }
    } else {
      evaluatedOffline = true;
      auditResult = checkOfflineProofValidation(proof);
    }

    const diffRewardsExp = { easy: 120, medium: 300, hard: 650, epic: 1200 };
    const diffRewardsRp = { easy: 10, medium: 25, hard: 55, epic: 120 };

    const baseExp = diffRewardsExp[activeTask.difficulty];
    const baseRp = diffRewardsRp[activeTask.difficulty];

    // Calculate initial goal blueprint integrity score and multiplier to prevent XP farming
    const taskIntegrity = calculateBlueprintIntegrity(activeTask.title, activeTask.description || "");
    const compositeMultiplier = auditResult.expMultiplier * taskIntegrity.multiplier;

    const gainedExp = Math.round(baseExp * compositeMultiplier);
    // Fail yields loss of Rank Points
    const gainedRp = auditResult.verified ? Math.round(baseRp * compositeMultiplier) : -10;

    // Handle Stat calculations
    let currentExp = stats.exp + gainedExp;
    let userLevel = stats.level;
    let targetExpNeeded = stats.expNeeded;

    // Level progress loop
    while (currentExp >= targetExpNeeded) {
      currentExp -= targetExpNeeded;
      userLevel += 1;
      targetExpNeeded = userLevel * 1000;
    }

    const newRpScore = Math.max(0, stats.rankPoints + gainedRp);
    const outputRank = evaluateRankForPoints(newRpScore);
    const isPromoted = outputRank !== stats.rank;

    // Setup clean today active strings
    const todayStr = new Date().toISOString().split("T")[0];
    const isNewStreakDay = stats.lastActiveDate !== todayStr;
    const updatedStreak = isNewStreakDay ? stats.dailyStreak + 1 : stats.dailyStreak;

    const finalizedStats: UserStats = {
      ...stats,
      level: userLevel,
      exp: currentExp,
      expNeeded: targetExpNeeded,
      rank: outputRank,
      rankPoints: newRpScore,
      dailyStreak: updatedStreak,
      lastActiveDate: todayStr,
      totalCompletedTasks: stats.totalCompletedTasks + (auditResult.verified ? 1 : 0)
    };

    const ledgerMsg: HistoryEvent = {
      id: `comp-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "task_completed",
      title: auditResult.verified 
        ? `TASK COMPLETED: ${activeTask.title.slice(0, 36)}...`
        : `EVIDENCE REJECTED: ${activeTask.title.slice(0, 36)}...`,
      description: auditResult.verified 
        ? `Audit Rating: ${auditResult.rating}/100. Verification code confirmed. ${isPromoted ? `Promoted to ${outputRank}!` : ""}`
        : `Evidence failed guidelines ${auditResult.detectedAIGeneratorActive ? "due to detected AI humanizer emulation" : ""}. lost rank points.`,
      expGained: auditResult.verified ? gainedExp : 0,
      rankPointsDelta: gainedRp
    };

    setStats(finalizedStats);
    setHistory((prev) => [ledgerMsg, ...prev]);

    // Update Daily Tasks progress checks!
    if (auditResult.verified) {
      setTimeout(() => {
        incrementDailyTaskProgress("complete_count", 1);
        if (auditResult.rating >= 80) {
          incrementDailyTaskProgress("high_rating", 1);
        }
      }, 100);
    }

    // Update individual task status
    setTasks((prev) =>
      prev.map((t) =>
        t.id === activeTaskId
          ? {
              ...t,
              status: auditResult.verified ? "completed" : "failed",
              verificationLog: {
                proofDescription: proof,
                verifiedAt: new Date().toISOString(),
                verified: auditResult.verified,
                rating: auditResult.rating,
                expMultiplier: auditResult.expMultiplier,
                feedback: auditResult.feedback + (evaluatedOffline ? " [OFFLINE EVAL]" : ""),
                detectedAIGeneratorActive: auditResult.detectedAIGeneratorActive,
                aiDetectionScore: auditResult.aiDetectionScore,
                aiReasoning: auditResult.aiReasoning
              }
            }
          : t
      )
    );

    setActiveTaskId(null);

    // System message feedback
    if (auditResult.verified) {
      setSystemMessage({
        text: `Evidence Approved ${evaluatedOffline ? "(Offline Local Audit)" : "(AI Model Audit)"} [Score: ${auditResult.rating}/100, Integrity: ${taskIntegrity.level}]. Gained ${gainedExp} EXP & ${gainedRp} RP. ${
          isPromoted ? `Rank Promoted to ${outputRank}` : ""
        }`,
        type: taskIntegrity.level === "WEAK" ? "warning" : "success"
      });
    } else {
      if (auditResult.detectedAIGeneratorActive) {
        setSystemMessage({
          text: `Critical Abuse Alarm: Artificial generation or humanized text detected (Probability: ${auditResult.aiDetectionScore}%). Accountability penalty applied (-10 RP).`,
          type: "error"
        });
      } else {
        setSystemMessage({
          text: `Evidence Rejected (Score: ${auditResult.rating}): Proof was too brief, generic, or failed validation. Subtracted -10 RP.`,
          type: "error"
        });
      }
    }
  };

  // Direct Operator Override Feedback dispute resolver
  const handleDisputeTask = (taskId: string, userFeedback: string) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    const diffRewardsExp = { easy: 120, medium: 300, hard: 650, epic: 1200 };
    const diffRewardsRp = { easy: 10, medium: 25, hard: 55, epic: 120 };

    const exp = diffRewardsExp[targetTask.difficulty];
    const rp = diffRewardsRp[targetTask.difficulty];

    // Restore the penalty of -10 AND reward full base RP as requested
    const penaltyRestored = 10;
    const gainedRp = rp + penaltyRestored;
    const gainedExp = exp;

    let currentExp = stats.exp + gainedExp;
    let userLevel = stats.level;
    let targetExpNeeded = stats.expNeeded;

    while (currentExp >= targetExpNeeded) {
      currentExp -= targetExpNeeded;
      userLevel += 1;
      targetExpNeeded = userLevel * 1000;
    }

    const newRpScore = Math.max(0, stats.rankPoints + gainedRp);
    const outputRank = evaluateRankForPoints(newRpScore);
    const isPromoted = outputRank !== stats.rank;

    const finalizedStats: UserStats = {
      ...stats,
      level: userLevel,
      exp: currentExp,
      expNeeded: targetExpNeeded,
      rank: outputRank,
      rankPoints: newRpScore,
      totalCompletedTasks: stats.totalCompletedTasks + 1
    };

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "completed",
              verificationLog: t.verificationLog
                ? {
                    ...t.verificationLog,
                    verified: true,
                    isDisputed: true,
                    userDisputeFeedback: userFeedback,
                    feedback: "Overridden by human operator feedback validation.",
                    detectedAIGeneratorActive: false
                  }
                : {
                    proofDescription: "Manually overridden with credentials.",
                    verifiedAt: new Date().toISOString(),
                    verified: true,
                    rating: 100,
                    expMultiplier: 1.0,
                    feedback: "Overridden by physical operator feedback validation.",
                    detectedAIGeneratorActive: false,
                    isDisputed: true,
                    userDisputeFeedback: userFeedback
                  }
            }
          : t
      )
    );

    const ledgerMsg: HistoryEvent = {
      id: `dispute-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "user_override",
      title: `DISPUTE SOLVED: ${targetTask.title.slice(0, 32)}...`,
      description: `Human overrode AI false-positive error. Reason: "${userFeedback}". Added +${gainedRp} RP and +${gainedExp} EXP.`,
      expGained: gainedExp,
      rankPointsDelta: gainedRp
    };

    setStats(finalizedStats);
    setHistory((prev) => [ledgerMsg, ...prev]);

    setSystemMessage({
      text: `Tactile Bypass Cleared: Humanness verified manually. Restored +${gainedRp} RP & earned +${gainedExp} EXP.`,
      type: "success"
    });
  };

  const handleRewardXP = (amount: number, reason: string) => {
    let currentExp = stats.exp + amount;
    let userLevel = stats.level;
    let targetExpNeeded = stats.expNeeded;

    while (currentExp >= targetExpNeeded) {
      currentExp -= targetExpNeeded;
      userLevel += 1;
      targetExpNeeded = userLevel * 1000;
    }

    const updatedStats: UserStats = {
      ...stats,
      level: userLevel,
      exp: currentExp,
      expNeeded: targetExpNeeded,
    };

    setStats(updatedStats);

    const newEvent: HistoryEvent = {
      id: `history_reward_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "focus_session",
      title: "AUDIO DECK CALIBRATED",
      description: `${reason.toUpperCase()}. Gained +${amount} EXP calibration points.`,
      expGained: amount,
      rankPointsDelta: 0,
    };
    setHistory(prev => [newEvent, ...prev]);

    setSystemMessage({
      text: `Sync calibration complete: ${reason}. Gained +${amount} EXP!`,
      type: "success"
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("velocity_session");
    setSession(null);
    setSystemMessage({
      text: "Operator link terminated. Authentication firewall activated.",
      type: "info"
    });
  };

  if (!session) {
    return (
      <SignupGate
        onCompleteAuth={(sessionData, customStats, customTasks, customHistory) => {
          setSession(sessionData);
          setSecureItem("velocity_session", sessionData);

          const user = sessionData.name.trim().toLowerCase();

          // Set active loaded state from parameter values or user-scoped localStorage backings
          const loadedStats = customStats || (localStorage.getItem(`velocity_stats_${user}`) ? JSON.parse(localStorage.getItem(`velocity_stats_${user}`)!) : null);
          const loadedTasks = customTasks || (localStorage.getItem(`velocity_tasks_${user}`) ? JSON.parse(localStorage.getItem(`velocity_tasks_${user}`)!) : null);
          const loadedHistory = customHistory || (localStorage.getItem(`velocity_history_${user}`) ? JSON.parse(localStorage.getItem(`velocity_history_${user}`)!) : null);

          if (loadedStats) {
            setStats(loadedStats);
          } else {
            setStats(DEFAULT_STATS);
          }

          if (loadedTasks) {
            setTasks(loadedTasks);
          } else {
            setTasks(DEFAULT_TASKS);
          }

          if (loadedHistory) {
            setHistory(loadedHistory);
          } else {
            setHistory(DEFAULT_HISTORY);
          }

          setSystemMessage({
            text: `Operator authenticated. Cognitive connection linked for ${sessionData.name}. Welcome back.`,
            type: "success"
          });
        }}
      />
    );
  }

  const activeTaskObj = tasks.find((t) => t.id === activeTaskId);

  return (
    <div className="flex flex-col md:flex-row min-h-screen theme-bg-app text-[#e0e0e0] font-sans antialiased">
      
      {/* LEFT COLUMN: Sidebar Navigation Module */}
      <aside className="w-full md:w-24 theme-bg-sidebar border-b md:border-b-0 md:border-r theme-border flex md:flex-col items-center py-5 md:py-8 justify-between md:justify-start gap-6 md:gap-10 px-6 md:px-0">
        
        {/* Logo Shield Accent */}
        <div className="w-10 h-10 rounded theme-bg-card border theme-border-card flex items-center justify-center">
          <div className="w-4 h-4 bg-[var(--theme-accent)] rounded-full shadow-[0_0_12px_var(--theme-glow-color)]"></div>
        </div>

        {/* Action Tabs */}
        <nav className="flex md:flex-col gap-4 md:gap-6">
          <button
            id="tab_nav_workspace"
            onClick={() => setCurrentTab("workspace")}
            title="Active Task Workspace"
            className={`w-9 h-9 rounded flex items-center justify-center transition-all duration-300 ${
              currentTab === "workspace"
                ? "border theme-accent-border theme-accent-bg theme-accent-text"
                : "border border-zinc-800 text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Grid size={15} />
          </button>

          <button
            id="tab_nav_standing"
            onClick={() => setCurrentTab("standing")}
            title="Standing Profile"
            className={`w-9 h-9 rounded flex items-center justify-center transition-all duration-300 ${
              currentTab === "standing"
                ? "border theme-accent-border theme-accent-bg theme-accent-text"
                : "border border-zinc-800 text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Award size={15} />
          </button>

          <button
            id="tab_nav_ledger"
            onClick={() => setCurrentTab("ledger")}
            title="Activity Ledger Logs"
            className={`w-9 h-9 rounded flex items-center justify-center transition-all duration-300 ${
              currentTab === "ledger"
                ? "border theme-accent-border theme-accent-bg theme-accent-text"
                : "border border-zinc-805 text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <History size={15} />
          </button>

          <button
            id="tab_nav_bloodlines"
            onClick={() => setCurrentTab("bloodlines")}
            title="Operator Board & Focus Bloodlines"
            className={`w-9 h-9 rounded flex items-center justify-center transition-all duration-300 ${
              currentTab === "bloodlines"
                ? "border theme-accent-border theme-accent-bg theme-accent-text"
                : "border border-zinc-805 text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Users size={15} />
          </button>
        </nav>

        {/* Mobile Profile Display & Logout */}
        <div className="flex md:hidden items-center gap-3">
          <div className="w-8 h-8 rounded-full border border-zinc-800 bg-[#111] flex items-center justify-center text-[9px] font-mono text-zinc-400 uppercase leading-none" title={`Operator: ${session?.name || "Physical"}`}>
            {(session?.name || "OP").slice(0, 2).toUpperCase()}
          </div>
          <button
            id="mobile_logout_action_btn"
            onClick={handleLogout}
            className="w-8 h-8 rounded border border-rose-955 bg-[#0c0507] text-rose-500 flex items-center justify-center hover:bg-rose-950/20 transition-all duration-300"
            title="Terminate operator link (Logout)"
          >
            <Power size={11} />
          </button>
        </div>

        {/* Bottom Profile Details */}
        <div className="hidden md:flex flex-col items-center gap-4 mt-auto">
          <div className="w-10 h-10 rounded-full border border-zinc-800 bg-[#111] flex items-center justify-center text-[10px] font-mono text-zinc-400 uppercase tracking-tighter" title={`Operator: ${session?.name || "Physical"}`}>
            {(session?.name || "OP").slice(0, 2).toUpperCase()}
          </div>
          <button
            id="logout_action_btn"
            onClick={handleLogout}
            className="w-9 h-9 rounded border border-rose-950 hover:border-rose-900 bg-[#0f0e10] text-rose-500 hover:bg-rose-950/25 flex items-center justify-center transition-all duration-300 shadow"
            title="Disconnect Operator Session (Logout)"
          >
            <Power size={13} />
          </button>
        </div>
      </aside>

      {/* RIGHT COLUMN: Primary Content Terminal */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* Header telemetry and profile */}
        <header className="h-auto md:h-24 border-b theme-border p-6 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-1 font-mono">Current Standing Protocol</h1>
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-xl md:text-2xl font-light tracking-tight text-white theme-text-primary uppercase">
                {stats.rank} // GRADE {Math.floor(stats.rankPoints / 100) + 1}
              </span>
              <span className="px-2 py-0.5 bg-cyan-950/20 theme-accent-bg text-cyan-400 theme-accent-text text-[9px] font-mono border border-cyan-500/30 theme-accent-border rounded uppercase">
                LVL {stats.level}
              </span>
              <span className="text-zinc-650">//</span>
              <span className="text-[10px] text-zinc-400 theme-text-secondary font-mono">
                {stats.rankPoints} RANK POINTS
              </span>
            </div>
          </div>

          {/* Quick Stats Telemetry metrics & Custom Theme Picker */}
          <div className="flex items-center gap-4 md:gap-6 flex-wrap">
            
            {/* Custom Theme Picker Panel */}
            <div className="flex items-center gap-3 border border-zinc-900 theme-border bg-[#0a0a0c] theme-bg-card p-2 rounded-lg text-xs leading-none">
              <span className="text-[9px] font-mono text-zinc-500 theme-text-muted uppercase tracking-wider font-bold">Theme:</span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "slate", name: "Slate", color: "bg-cyan-500 border-cyan-400 font-sans" },
                  { id: "midnight", name: "Midnight", color: "bg-violet-500 border-violet-400 font-sans" },
                  { id: "emerald", name: "Emerald", color: "bg-emerald-500 border-emerald-400 font-sans" },
                  { id: "amber", name: "Amber", color: "bg-amber-500 border-amber-400 font-sans" },
                  { id: "light", name: "Light", color: "bg-stone-200 border-zinc-400 text-black font-sans" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id);
                      setIsAutoTheme(false);
                    }}
                    title={`Apply ${t.name} Theme`}
                    className={`w-3.5 h-3.5 rounded-full border transition-all duration-200 focus:outline-none cursor-pointer ${t.color} ${
                      theme === t.id ? "scale-140 ring-1 ring-white" : "opacity-60 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
              <div className="h-4 w-[1px] bg-zinc-805"></div>
              <button
                onClick={() => setIsAutoTheme(!isAutoTheme)}
                title="Toggle time-based theme swap: Midnight (Night) & Slate (Day)"
                className={`flex items-center gap-1.5 font-mono text-[9px] font-medium py-0.5 px-2 rounded border cursor-pointer transition-all duration-250 ${
                  isAutoTheme
                    ? "bg-cyan-950/20 border-cyan-500/35 text-cyan-400"
                    : "bg-black border-zinc-900 text-zinc-500 hover:text-zinc-400"
                }`}
              >
                <Clock size={10} className={isAutoTheme ? "animate-pulse text-cyan-400" : "text-zinc-500"} />
                <span>Auto: {isAutoTheme ? "ON" : "OFF"}</span>
              </button>
            </div>

            <div className="h-8 w-[1px] bg-zinc-800 hidden md:block"></div>

            <div className="text-right leading-none hidden xl:block">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider mb-1 font-mono">Linked Operator</p>
              <p className="text-xs font-mono text-cyan-400 theme-accent-text font-semibold uppercase">{session?.name}</p>
            </div>
            <div className="h-8 w-[1px] bg-zinc-800 hidden xl:block"></div>
            <div className="text-right leading-none">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider mb-1 font-mono">Consistency Streak</p>
              <p className="text-base font-mono text-emerald-400 theme-success-text font-bold">{stats.dailyStreak} DAYS</p>
            </div>
            <div className="h-8 w-[1px] bg-zinc-800"></div>
            <div className="text-right leading-none">
              <p className="text-[9px] text-zinc-500 uppercase tracking-wider mb-1 font-mono">Completed Actions</p>
              <p className="text-base font-mono text-white theme-text-primary">{stats.totalCompletedTasks}</p>
            </div>
          </div>
        </header>

        {/* Dynamic Warning Alert Bar */}
        {systemMessage && (
          <div className={`px-6 py-3 border-b text-xs flex items-center justify-between gap-3.5 ${
            systemMessage.type === "error" 
              ? "bg-rose-950/10 border-rose-900/30 text-rose-400" 
              : systemMessage.type === "warning"
              ? "bg-amber-950/15 border-amber-800/30 text-amber-400"
              : systemMessage.type === "success"
              ? "bg-emerald-950/10 border-emerald-900/30 text-emerald-400"
              : "bg-zinc-900/30 border-[#1a1a1a] text-zinc-400"
          }`}>
            <div className="flex items-center gap-2">
              <ShieldAlert size={13} className="flex-none" />
              <span>{systemMessage.text}</span>
            </div>
            <button 
              onClick={() => setSystemMessage(null)} 
              className="text-[10px] font-mono hover:text-white uppercase transition-colors"
            >
              DISMISS
            </button>
          </div>
        )}

        {/* Main interactive frame container */}
        <div className="flex-1 p-6 md:p-10 overflow-y-auto">
          {activeTaskId && activeTaskObj ? (
            
            /* Focus Room Monitor with Focus Sound Mixer right underneath */
            <div className="space-y-6">
              <FocusMonitor
                task={activeTaskObj}
                isBypassMode={isBypassMode}
                onPauseToggle={handlePauseToggle}
                onStopSession={handleStopSession}
                onPresenceFailed={handlePresenceFailed}
                onCompleteWithProof={handleCompleteWithProof}
              />
              <SpotifyPlayer onRewardXP={handleRewardXP} />
            </div>

          ) : (

            /* Normal Navigation Panels */
            <AnimatePresence mode="wait">
              {currentTab === "workspace" && (
                <motion.div
                  key="workspace"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between flex-wrap gap-4 border-b border-[#1a1a1a] pb-4">
                    <div>
                      <h2 className="text-sm font-display font-medium tracking-widest text-[#f3f4f6] uppercase">ACTIVE WORKSPACE BLUEPRINTS</h2>
                      <p className="text-xs text-zinc-500 mt-1">Initialize focus sessions. Maintain your physical presence to earn EXP and climb rank ladder tiers.</p>
                    </div>
                    
                    <button
                      id="launch_create_modal_btn"
                      onClick={() => setIsCreateOpen(true)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-white text-black font-mono font-bold text-xs uppercase tracking-wider hover:bg-neutral-200 transition-colors cursor-pointer"
                    >
                      <Plus size={12} />
                      NEW PROTOCOL
                    </button>
                  </div>

                  {/* Realtime Search & Category Chips Filtering Unified Panel */}
                  <div className="bg-[#070709] border border-zinc-900/60 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-4 justify-between">
                    {/* Search Field */}
                    <div className="relative w-full md:max-w-xs">
                      <Search size={12} className="absolute left-3 top-3 text-zinc-550" />
                      <input
                        type="text"
                        placeholder="Search workspace cards..."
                        value={taskSearchQuery}
                        onChange={(e) => setTaskSearchQuery(e.target.value)}
                        className="w-full bg-black text-xs text-zinc-200 rounded pl-8.5 pr-10 py-2 border border-zinc-900 focus:border-cyan-500/50 focus:outline-none placeholder-zinc-655"
                      />
                      {taskSearchQuery && (
                        <button
                          onClick={() => setTaskSearchQuery("")}
                          className="absolute right-2.5 top-2.5 hover:text-white text-zinc-500 text-[10px] font-mono cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* Category Filter Chips */}
                    <div className="flex items-center gap-2 flex-wrap text-xs md:justify-end">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold tracking-wider mr-1">Filter Categories:</span>
                      <button
                        onClick={() => setSelectedCategories([])}
                        className={`px-2.5 py-1 rounded text-[10px] uppercase font-mono tracking-wider border cursor-pointer transition-all duration-155 ${
                          selectedCategories.length === 0
                            ? "bg-cyan-950/20 border-cyan-500/35 text-cyan-400"
                            : "bg-black border-zinc-900 text-zinc-500 hover:text-zinc-300"
                        }`}
                      >
                        ALL
                      </button>
                      {(["work", "fitness", "health", "learning", "finance", "other"] as TaskCategory[]).map((cat) => {
                        const isActive = selectedCategories.includes(cat);
                        const tagColors: Record<TaskCategory, string> = {
                          work: "text-amber-400 border-amber-900/10",
                          fitness: "text-orange-400 border-orange-900/10",
                          health: "text-emerald-400 border-emerald-900/10",
                          learning: "text-indigo-400 border-indigo-900/10",
                          finance: "text-rose-400 border-rose-900/10",
                          other: "text-slate-400 border-slate-900/10",
                        };

                        const activeColors: Record<TaskCategory, string> = {
                          work: "bg-amber-950/30 border-amber-500/40 text-amber-300",
                          fitness: "bg-orange-950/30 border-orange-500/40 text-orange-300",
                          health: "bg-emerald-950/30 border-emerald-500/40 text-emerald-300",
                          learning: "bg-indigo-950/30 border-indigo-500/40 text-indigo-300",
                          finance: "bg-rose-950/30 border-rose-500/40 text-rose-300",
                          other: "bg-slate-900 border-zinc-500/40 text-zinc-200",
                        };

                        return (
                          <button
                            key={cat}
                            onClick={() => {
                              if (isActive) {
                                setSelectedCategories(selectedCategories.filter(c => c !== cat));
                              } else {
                                setSelectedCategories([...selectedCategories, cat]);
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-[10px] uppercase font-mono tracking-wider border cursor-pointer transition-all duration-150 ${
                              isActive
                                ? activeColors[cat]
                                : `bg-black border-zinc-900 text-zinc-400 hover:text-zinc-200 hover:border-zinc-800`
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daily Calibration Objectives Bar */}
                  <div className="bg-[#050505] border border-zinc-900/80 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                        <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#f3f4f6]">DAILY CALIBRATION OBJECTIVES</h3>
                      </div>
                      <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest leading-none">
                        Refreshes every calendar cycle
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {(stats.dailyTasks || generateDailyTasks(new Date().toISOString().split("T")[0])).map((dTask) => {
                        const percent = Math.min(100, Math.floor((dTask.progress / dTask.target) * 100));
                        return (
                          <div 
                            key={dTask.id}
                            className={`p-3.5 rounded border transition-all ${
                              dTask.completed 
                                ? "bg-emerald-950/10 border-emerald-900/30 opacity-70"
                                : "bg-zinc-950/40 border-zinc-900/60 hover:border-zinc-800"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className={`text-xs font-semibold uppercase tracking-tight ${dTask.completed ? "text-emerald-400 line-through" : "text-zinc-200"}`}>
                                {dTask.title}
                              </h4>
                              <div className="text-right flex-none">
                                <span className="text-[10px] font-mono text-cyan-400 block font-semibold">+{dTask.expReward} EXP</span>
                                <span className="text-[9px] font-mono text-[#a5b4fc] block font-semibold">+{dTask.rpReward} RP</span>
                              </div>
                            </div>

                            <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">{dTask.description}</p>

                            <div className="mt-3.5 space-y-1">
                              <div className="flex justify-between text-[9px] font-mono text-zinc-400 leading-none">
                                <span className="uppercase">{dTask.completed ? "OPTIMIZED" : "CALIBRATING"}</span>
                                <span>{dTask.progress} / {dTask.target} {dTask.type === "focus_minutes" ? "mins" : "unit"} ({percent}%)</span>
                              </div>
                              <div className="h-1 w-full bg-zinc-900 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full transition-all duration-300 ${dTask.completed ? "bg-emerald-500" : "bg-cyan-500"}`}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Built-in Spotify & Procedural Focus Sound Deck */}
                  <SpotifyPlayer onRewardXP={handleRewardXP} />

                  {/* AI Suggestion Panel */}
                  <AISuggestions
                    userGoals={session?.goals || ""}
                    history={history}
                    currentTasks={tasks}
                    onDeployTask={handleCreateTask}
                  />

                  {/* Task blueprint grid list */}
                  {tasks.length === 0 ? (
                    <div className="py-16 text-center border border-dashed border-zinc-800 rounded-xl max-w-xl mx-auto flex flex-col items-center justify-center p-6 space-y-4">
                      <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500">
                        <Sliders size={18} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-zinc-300 uppercase tracking-widest">NO DOCKED TASK FLOWS</p>
                        <p className="text-xs text-zinc-500 max-w-xs leading-normal">
                          All systems clear. Prepare a custom focus sequence and physical constraints parameters to proceed.
                        </p>
                      </div>
                      <button
                        onClick={() => setIsCreateOpen(true)}
                        className="py-1.5 px-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 font-mono text-xs uppercase tracking-widest cursor-pointer"
                      >
                        LAUNCH DEPLOY MODAL
                      </button>
                    </div>
                  ) : filteredTasks.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-zinc-[#1a1a1a]/50 rounded-xl max-w-md mx-auto flex flex-col items-center justify-center p-6 space-y-3">
                      <p className="text-xs font-semibold text-zinc-400 uppercase font-mono tracking-widest">No matching task flows recognized</p>
                      <p className="text-[11px] text-zinc-550 leading-normal font-sans">
                        No protocols match your search query or selected category filters. Refine criteria parameter keys or reset current filter tags.
                      </p>
                      <button
                        onClick={() => {
                          setTaskSearchQuery("");
                          setSelectedCategories([]);
                        }}
                        className="py-1.5 px-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-350 text-[10px] font-mono uppercase tracking-wider rounded cursor-pointer"
                      >
                        Reset Filtration Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onStartFocus={handleStartFocus}
                          onDelete={handleDeleteTask}
                          onRestart={handleRestartTask}
                          onDispute={handleDisputeTask}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {currentTab === "standing" && (
                <motion.div
                  key="standing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <StatsDashboard
                    stats={stats}
                    history={history}
                    onTriggerDecayCheck={() => triggerInactivityCheck()}
                    onSimulateInactivity={handleSimulateInactivity}
                    leaderboard={leaderboard}
                  />

                  {/* Historical Rank Points Progression Area */}
                  <div className="mt-8">
                    <RankHistoryChart currentPoints={stats.rankPoints} history={history} />
                  </div>

                  {/* Operator Backup/Sync Core Grid Panel */}
                  <div className="mt-8 bg-[#0a0a0c] border border-zinc-900 rounded-xl p-6 space-y-4 max-w-full text-left">
                    <div className="flex items-center gap-2 border-b border-zinc-900 pb-3">
                      <Database className="text-cyan-500 w-4 h-4" />
                      <div>
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">Identity Core Cryptography Panel</h3>
                        <p className="text-[10px] text-zinc-550 font-mono font-medium">// BACKUP PROTOCOL SYSTEM</p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
                      Your operator ranking is tied directly to this machine's local database. To prevent loss of EXP metrics, level indices, or verified logs upon cache clears (such as on Cloudflare Pages static environments), download your secure **Identity Core backup** periodically.
                    </p>

                    <div className="flex flex-wrap gap-3 pt-1">
                      {/* Export Identity Core file download */}
                      <button
                        onClick={() => {
                          const exportData = {
                            session,
                            stats,
                            tasks,
                            history
                          };
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
                          const downloadAnchor = document.createElement('a');
                          downloadAnchor.setAttribute("href", dataStr);
                          downloadAnchor.setAttribute("download", `velocity_identity_core_${session?.name || 'operator'}.json`);
                          document.body.appendChild(downloadAnchor);
                          downloadAnchor.click();
                          downloadAnchor.remove();
                          setSystemMessage({ text: "Identity core decrypted and exported. Save this file to restore progress elsewhere.", type: "success" });
                        }}
                        className="py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-cyan-400 font-mono text-[10px] uppercase font-bold tracking-wider rounded transition flex items-center gap-2"
                      >
                        <Download size={12} />
                        EXPORT IDENTITY CORE (.JSON)
                      </button>

                      {/* Import Identity Core file upload */}
                      <label className="cursor-pointer py-2.5 px-4 bg-zinc-900 hover:bg-[#12141c] border border-zinc-800 text-emerald-400 font-mono text-[10px] uppercase font-bold tracking-wider rounded transition flex items-center gap-2">
                        <Upload size={12} />
                        IMPORT IDENTITY CORE (.JSON)
                        <input
                          type="file"
                          accept=".json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = (evt) => {
                              try {
                                const raw = evt.target?.result as string;
                                const backup = JSON.parse(raw);
                                if (backup && backup.session && backup.session.name && backup.session.passcode) {
                                  setSession(backup.session);
                                  localStorage.setItem("velocity_session", JSON.stringify(backup.session));
                                  setStats(backup.stats || DEFAULT_STATS);
                                  setTasks(backup.tasks || DEFAULT_TASKS);
                                  setHistory(backup.history || DEFAULT_HISTORY);
                                  setSystemMessage({ text: "Identity core parsed successfully. Reconfigured active session telemetry indices.", type: "success" });
                                } else {
                                  setSystemMessage({ text: "Defective file structure. Restructure parameters not detected.", type: "error" });
                                }
                              } catch {
                                setSystemMessage({ text: "JSON decode failure. Verify copy syntax.", type: "error" });
                              }
                            };
                            reader.readAsText(file);
                          }}
                        />
                      </label>

                      {/* Manual Cloud Sync anchor */}
                      <button
                        onClick={async () => {
                          if (session) {
                            setSystemMessage({ text: "Broadcasting identity core to network cloud server...", type: "info" });
                            try {
                              const res = await fetch("/api/profiles/save", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  name: session.name,
                                  passcode: session.passcode,
                                  stats: stats,
                                  tasks: tasks,
                                  history: history,
                                  goals: session.goals,
                                  age: session.age,
                                  signupTime: session.signupTime,
                                  secureToken: session.secureToken
                                })
                              });
                              if (res.ok) {
                                setSystemMessage({ text: "Core Database Synced: Cloud snap archive generated successfully.", type: "success" });
                              } else {
                                throw new Error();
                              }
                            } catch {
                              setSystemMessage({ text: "Cloud sync failed. Running in single-operator offline sandbox mode.", type: "error" });
                            }
                          }
                        }}
                        className="py-2.5 px-4 bg-zinc-950 hover:bg-zinc-900 border border-zinc-900 hover:border-cyan-800/30 text-zinc-400 hover:text-cyan-400 font-mono text-[10px] uppercase font-bold tracking-wider rounded transition flex items-center gap-2"
                      >
                        <RefreshCw size={11} className="text-cyan-500" />
                        CLOUD SYNC TELEMETRY
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {currentTab === "ledger" && (
                <motion.div
                  key="ledger"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6 max-w-3xl mx-auto"
                >
                  <div className="border-b border-[#1a1a1a] pb-4">
                    <h2 className="text-sm font-display font-medium tracking-widest text-[#f3f4f6] uppercase">AUDIT HISTORY LEDGER</h2>
                    <p className="text-xs text-zinc-500 mt-1">Chronological record of verified activity checklists, standing adjustments, and decays.</p>
                  </div>

                  <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden divide-y divide-zinc-900/60 font-mono text-xs">
                    {history.length === 0 ? (
                      <div className="p-8 text-center text-zinc-600">
                        No operations registered in system log. Complete tasks to compile logs.
                      </div>
                    ) : (
                      history.map((evt) => (
                        <div key={evt.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#111115]/30 transition-colors">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                evt.type === "task_completed" 
                                  ? "bg-emerald-950 text-emerald-400 border border-emerald-900/30"
                                  : evt.type === "decay_event" || evt.type === "check_failed"
                                  ? "bg-rose-950 text-rose-400 border border-rose-900/30"
                                  : "bg-zinc-900 text-zinc-400 border border-zinc-800"
                              }`}>
                                {evt.type.toUpperCase()}
                              </span>
                              <span className="text-neutral-300 font-semibold">{evt.title}</span>
                            </div>
                            <p className="text-zinc-500 font-sans text-xs">{evt.description}</p>
                          </div>
                          
                          <div className="flex md:flex-col items-start md:items-end justify-between md:justify-center text-right border-t md:border-t-0 border-zinc-900/50 pt-2 md:pt-0">
                            <span className="text-[10px] text-zinc-600 block">{new Date(evt.timestamp).toLocaleString()}</span>
                            <div className="flex gap-2.5 mt-0.5">
                              {evt.expGained ? (
                                <span className="text-emerald-400 font-bold">+{evt.expGained} EXP</span>
                              ) : null}
                              {evt.rankPointsDelta > 0 ? (
                                <span className="text-cyan-400">+{evt.rankPointsDelta} RP</span>
                              ) : evt.rankPointsDelta < 0 ? (
                                <span className="text-rose-500">{evt.rankPointsDelta} RP</span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}

              {currentTab === "bloodlines" && (
                <motion.div
                  key="bloodlines"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="max-w-6xl mx-auto"
                >
                  <BloodlinesClanPortal
                    bloodlines={bloodlines}
                    currentUserName={session?.name || "Anonymous OP"}
                    currentUserPoints={stats.rankPoints}
                    currentUserRank={stats.rank}
                    currentUserStreak={stats.dailyStreak}
                    isOnline={isOnline}
                    onCreateClan={handleCreateClan}
                    onJoinClan={handleJoinClan}
                    onRecruitPeer={handleRecruitPeer}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Footer info system specs */}
        <footer className="h-14 md:h-12 bg-zinc-950 border-t border-[#1a1a1a] px-6 md:px-10 flex flex-col md:flex-row items-center justify-between py-4 md:py-0 gap-2">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Telemetry Secure</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400"></div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Focus Scanning Active</span>
            </div>
          </div>
          <p className="text-[10px] text-zinc-700 font-mono tracking-tighter uppercase">
            OPERATOR: {stats.rank.toUpperCase()} // LEVEL_SYSTEM_{stats.level} // BUILD_PROD_Z79
          </p>
        </footer>
      </main>

      {/* Initialize / Create Blueprint Modal */}
      <CreateTaskModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateTask}
      />
    </div>
  );
}
