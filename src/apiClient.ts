import { supabase } from "./supabaseClient";
import { LeaderboardPlayer, UserSession, UserStats, Task, HistoryEvent } from "./types";

// Dynamic checker to verify if a raw fetch is likely to return 404 because server is absent
async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000); // Fail-safe short timeout
  
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// -------------------------------------------------------------
// OFFLINE AUTOMATED AI-GENERATION DETECTION HEURISTIC
// -------------------------------------------------------------
export function checkOfflineAIDetection(text: string): { detectedAIGeneratorActive: boolean; aiDetectionScore: number; aiReasoning: string } {
  const lowercase = text.toLowerCase();
  
  // Indicators of humanizer instructions or copy-paste AI bypass prompts
  const humanizerPhrases = [
    "bypass ai", "avoid ai detection", "written from a human perspective", 
    "as a human operator", "act like a human", "simulate a human",
    "write casually", "use human-like style", "make it sound human",
    "undertook the task", "did indeed complete", "humanized report"
  ];
  
  // Classic ChatGPT/Gemini structural clichés and stilted transitional fillers
  const aiClichés = [
    "delve", "testament", "tapestry", "moreover", "furthermore", "in conclusion",
    "foster", "synergy", "cutting-edge", "game-changer", "pivotal role",
    "not only", "but also", "it is important to note", "first and foremost",
    "demystify", "embark on", "robust framework"
  ];

  let matches = 0;
  const reasonList: string[] = [];

  for (const phrase of humanizerPhrases) {
    if (lowercase.includes(phrase)) {
      matches += 2;
      reasonList.push(`Flagged humanizer signature: "${phrase}"`);
    }
  }

  for (const word of aiClichés) {
    if (lowercase.includes(word)) {
      matches += 1;
      reasonList.push(`Flagged stilted AI term: "${word}"`);
    }
  }

  // Check for perfect casing/formatting structure commonly associated with copy-paste from chatbots
  if (text.includes("### ") || (text.includes("**") && text.split("\n").length > 3)) {
    matches += 1.5;
    reasonList.push("Formatted with extensive chatbot-style markdown constructs");
  }

  const score = Math.min(100, Math.round((matches / 4) * 100));
  const detected = score >= 45;

  return {
    detectedAIGeneratorActive: detected,
    aiDetectionScore: score,
    aiReasoning: detected 
      ? `System detected suspicious signature clusters. Signs: ${reasonList.join("; ")}`
      : "Prose characteristics compile within normal organic human writing thresholds."
  };
}

// -------------------------------------------------------------
// LEADERBOARD RETRIEVAL
// -------------------------------------------------------------
export async function fetchLeaderboard(): Promise<any[]> {
  // Mode A: Direct Supabase Select
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("leaderboard")
        .select("*")
        .order("rank_points", { ascending: false })
        .limit(20);

      if (!error && data && data.length > 0) {
        return data.map((item: any) => ({
          name: item.name,
          rankPoints: item.rank_points,
          rank: item.rank,
          avatarColor: item.avatar_color || "from-teal-400 to-emerald-400 animate-pulse",
          status: item.status || "ONLINE",
          streak: item.streak || 0
        }));
      }
    } catch (err) {
      console.warn("[Supabase Direct Leaderboard Error] Falling back to REST API:", err);
    }
  }

  // Mode B: Call Backend Express Endpoint
  try {
    const res = await safeFetch("/api/leaderboard");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch (err) {
    console.warn("[API Leaderboard Fetch Failure] Returning clean simulation markers:", err);
  }

  // Offline Fallback
  return [];
}

// -------------------------------------------------------------
// PROFILE SAVING / CLOUD SYNC
// -------------------------------------------------------------
export async function saveProfile(payload: {
  name: string;
  passcode: string;
  stats?: UserStats;
  tasks?: Task[];
  history?: HistoryEvent[];
  goals: string;
  age: number;
  signupTime: string;
  secureToken: string;
  email?: string;
}): Promise<{ success: boolean; message?: string }> {
  const key = String(payload.name).trim().toLowerCase();

  // Mode A: Direct Supabase Save Link
  if (supabase) {
    try {
      // 1. Check/Validate username passcode alignment (baseline security)
      const { data: profile, error: fetchErr } = await supabase
        .from("profiles")
        .select("passcode")
        .eq("name", key)
        .maybeSingle();

      if (profile && profile.passcode !== String(payload.passcode)) {
        throw new Error("Access credentials reject: secure passcode signature mismatch.");
      }

      // 2. Upsert Profile core
      const { error: upsertErr } = await supabase
        .from("profiles")
        .upsert({
          name: key,
          display_name: String(payload.name).trim(),
          passcode: String(payload.passcode),
          stats: payload.stats || null,
          tasks: payload.tasks || [],
          history: payload.history || [],
          goals: String(payload.goals || ""),
          age: Number(payload.age) || 0,
          signup_time: payload.signupTime || new Date().toISOString(),
          secure_token: payload.secureToken,
          email: payload.email ? String(payload.email).trim() : null,
          updated_at: new Date().toISOString()
        });

      if (upsertErr) {
        throw upsertErr;
      }

      // 3. Upsert Leaderboard stats if provided
      if (payload.stats) {
        await supabase
          .from("leaderboard")
          .upsert({
            name: String(payload.name).trim(),
            normalized_name: key,
            rank_points: Number(payload.stats.rankPoints) || 0,
            rank: String(payload.stats.rank || "Slate"),
            streak: Number(payload.stats.dailyStreak) || 0,
            avatar_color: "from-teal-400 to-emerald-400 animate-pulse",
            status: "ONLINE",
            updated_at: new Date().toISOString()
          });
      }

      return { success: true, message: "Core Database Synced: Cloud snap archive generated successfully." };
    } catch (err: any) {
      console.warn("[Supabase Direct Save Sync Failure] Falling back to backend endpoints:", err.message || err);
    }
  }

  // Mode B: Call Backend Express Endpoint
  try {
    const res = await safeFetch("/api/profiles/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      return { success: true, message: "Core Database Synced: Cloud snap archive generated successfully." };
    }
  } catch (err) {
    console.warn("[API Core Sync Fail] Saved to localized device storage context.");
  }

  // Local storage is updated individually on App context, so returning true enables silent offline operation
  return { success: true, message: "Saved to local offline performance cache successfully." };
}

// -------------------------------------------------------------
// PROFILE RE-ESTABLISH IDENTITY (LOGIN)
// -------------------------------------------------------------
export async function loginProfile(name: string, passcode: string): Promise<{
  success: boolean;
  session: UserSession;
  stats?: UserStats;
  tasks?: Task[];
  history?: HistoryEvent[];
}> {
  const key = String(name).trim().toLowerCase();

  // Mode A: Direct Supabase Authed Lookup
  if (supabase) {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("name", key)
        .maybeSingle();

      if (profile) {
        if (profile.passcode !== String(passcode)) {
          throw new Error("Access credentials reject: secure passcode signature mismatch.");
        }

        return {
          success: true,
          session: {
            name: profile.display_name || profile.name,
            age: profile.age,
            goals: profile.goals,
            signupTime: profile.signup_time,
            secureToken: profile.secure_token,
            passcode: profile.passcode,
            email: profile.email || undefined
          },
          stats: profile.stats,
          tasks: profile.tasks,
          history: profile.history
        };
      }
    } catch (err: any) {
      console.warn("[Supabase Direct Login Error]:", err.message || err);
      if (err.message && err.message.includes("passcode")) {
        throw err;
      }
    }
  }

  // Mode B: Call Backend Express Endpoint
  try {
    const res = await safeFetch("/api/profiles/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), passcode: passcode })
    });
    if (res.ok) {
      return await res.json();
    } else if (res.status === 401) {
      throw new Error("Access credentials reject: secure passcode signature mismatch.");
    }
  } catch (err: any) {
    console.warn("[API Login Failure] Falling back to device file storage search index:", err.message || err);
    if (err.message && err.message.includes("passcode")) {
      throw err;
    }
  }

  // Mode C: Client-side local verification (device sandboxed profile matching)
  const userSlug = name.trim().toLowerCase();
  const localStats = localStorage.getItem(`velocity_stats_${userSlug}`);
  const localSessionStr = localStorage.getItem(`velocity_session`);
  
  if (localSessionStr) {
    try {
      // In a real local lookup, we might decode an encrypted session or check active cached session
      const parsedSession = JSON.parse(localSessionStr) as UserSession;
      if (parsedSession.name.toLowerCase() === userSlug) {
        if (parsedSession.passcode === String(passcode)) {
          let statsObj: UserStats | undefined;
          let tasksObj: Task[] = [];
          let historyObj: HistoryEvent[] = [];
          
          if (localStats) statsObj = JSON.parse(localStats);
          const tasksStr = localStorage.getItem(`velocity_tasks_${userSlug}`);
          if (tasksStr) tasksObj = JSON.parse(tasksStr);
          const historyStr = localStorage.getItem(`velocity_history_${userSlug}`);
          if (historyStr) historyObj = JSON.parse(historyStr);

          return {
            success: true,
            session: parsedSession,
            stats: statsObj,
            tasks: tasksObj,
            history: historyObj
          };
        } else {
          throw new Error("Access credentials reject: secure passcode signature mismatch.");
        }
      }
    } catch (parseErr: any) {
      if (parseErr.message?.includes("passcode")) throw parseErr;
    }
  }

  throw new Error("Identity profile not found in active telemetry databases.");
}

// -------------------------------------------------------------
// SECURE INSTANT PASSCODE RECOVERY
// -------------------------------------------------------------
export async function forgotPassword(name: string, email: string): Promise<{
  success: boolean;
  message: string;
  passcode: string;
  email: string;
}> {
  const key = String(name).trim().toLowerCase();
  const requestEmail = String(email).trim().toLowerCase();

  // Mode A: Direct Supabase Recovery
  if (supabase) {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("name", key)
        .maybeSingle();

      if (profile) {
        const storedEmail = String(profile.email || "").trim().toLowerCase();
        if (storedEmail && storedEmail === requestEmail) {
          return {
            success: true,
            message: "Signature credentials verified. Recovery link dispatched to secure terminal output below.",
            passcode: profile.passcode,
            email: profile.email
          };
        } else {
          throw new Error("Identity recovery reject: secure registered recovery email mismatch.");
        }
      }
    } catch (err: any) {
      console.warn("[Supabase Direct Password Recovery Error]:", err.message || err);
      if (err.message && err.message.includes("email mismatch")) {
        throw err;
      }
    }
  }

  // Mode B: Call Backend Express Endpoint
  try {
    const res = await safeFetch("/api/profiles/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), email: email.trim() })
    });
    if (res.ok) {
      return await res.json();
    } else {
      const errPayload = await res.json();
      throw new Error(errPayload.error || "Credentials retrieve error.");
    }
  } catch (err: any) {
    console.warn("[API Passcode Recovery Failure] Safe local ledger lookup starting:", err.message || err);
    if (err.message && (err.message.includes("mismatch") || err.message.includes("reject"))) {
      throw err;
    }
  }

  // Mode C: Client Offline Lookup from active local structures
  const localSessionStr = localStorage.getItem(`velocity_session`);
  if (localSessionStr) {
    try {
      const parsedSession = JSON.parse(localSessionStr) as UserSession;
      if (parsedSession.name.toLowerCase() === key) {
        const storedEmail = String(parsedSession.email || "").trim().toLowerCase();
        if (storedEmail && storedEmail === requestEmail) {
          return {
            success: true,
            message: "Offline ledger credentials verified. Passcode recovered successfully.",
            passcode: parsedSession.passcode,
            email: parsedSession.email || ""
          };
        } else {
          throw new Error("Identity recovery reject: secure registered recovery email mismatch.");
        }
      }
    } catch (parseErr: any) {
      if (parseErr.message?.includes("email mismatch")) throw parseErr;
    }
  }

  throw new Error("Operator signature and registered email pair not found in telemetry database.");
}

// -------------------------------------------------------------
// VERIFY COMPLETED TASK EVIDENCE LOG
// -------------------------------------------------------------
export async function verifyTask(
  taskTitle: string,
  taskDescription: string,
  proofDescription: string
): Promise<{
  verified: boolean;
  rating: number;
  expMultiplier: number;
  feedback: string;
  detectedAIGeneratorActive: boolean;
  aiDetectionScore: number;
  aiReasoning: string;
}> {
  // Mode A: Post to backend node server (which implements AI model generate content)
  try {
    const res = await safeFetch("/api/verify-task", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskTitle, taskDescription, proofDescription })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("[API Task Verification Timeout] Running local offline heuristics...", err);
  }

  // Mode B: Local offline verification engine fallback
  const heuristicResults = checkOfflineAIDetection(proofDescription);
  let rating = 70;
  let expMultiplier = 1.0;
  let feedback = "Solid evidence report submitted. General parameters satisfied.";
  let verified = !heuristicResults.detectedAIGeneratorActive;

  if (heuristicResults.detectedAIGeneratorActive) {
    rating = 20;
    expMultiplier = 0.0;
    feedback = "Evidence flagged by offline AI detector. Signals point to machine generation or humanizer bypass.";
  } else if (proofDescription.trim().length < 25) {
    verified = false;
    rating = 20;
    expMultiplier = 0.0;
    feedback = "Local audit failed. Evidence logs are too brief to confirm physical execution.";
  } else if (proofDescription.trim().length > 120) {
    rating = 92;
    expMultiplier = 1.35;
    feedback = "Exemplary detail level recorded. Human focus verification cleared.";
  }

  return {
    verified,
    rating,
    expMultiplier,
    feedback,
    detectedAIGeneratorActive: heuristicResults.detectedAIGeneratorActive,
    aiDetectionScore: heuristicResults.aiDetectionScore,
    aiReasoning: heuristicResults.aiReasoning,
  };
}

// -------------------------------------------------------------
// DEVELOP RECOMMENDATIONS / DYNAMIC FOCUS PLANS
// -------------------------------------------------------------
export async function suggestTasks(
  goals: string,
  history: HistoryEvent[],
  currentTasks: Task[]
): Promise<{ suggestions: any[] }> {
  // Mode A: Post to backend AI generator
  try {
    const res = await safeFetch("/api/gemini/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goals, history, currentTasks })
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn("[API Tasks Recommender Timeout] Initiating client-side personal trajectory calibration...", err);
  }

  // Mode B: Trajectory Fallback logic on client side
  const lowercaseGoals = goals.toLowerCase();
  let fallbacks = [
    {
      title: "Calibrate High-Integrity Deep Focus Blocks",
      description: "Engage in a 25-minute uninterrupted work sprint focused on your top priority item. Ensure browser alerts are completely silenced during this Deep Focus session.",
      category: "work",
      difficulty: "easy",
      estimatedMinutes: 25,
      expAward: 20,
      rationale: "Selected as an baseline productivity baseline calibration for deep focus."
    },
    {
      title: "Accelerate Technical Learning Modules",
      description: "Read one engineering or academic documentation chapter related to your calibration goals, write down 3 conceptual takeaways, and commit them to memory.",
      category: "learning",
      difficulty: "medium",
      estimatedMinutes: 45,
      expAward: 40,
      rationale: "Custom-aligned with your intent to expand modern cognitive and technical skill sets."
    },
    {
      title: "Physical Refueling and Agility Run",
      description: "Execute a target 15-minute cardiovascular physical challenge or high-intensity interval conditioning routine to oxygenate the brain core.",
      category: "fitness",
      difficulty: "medium",
      estimatedMinutes: 15,
      expAward: 35,
      rationale: "Suggested to calibrate high neuro-cognitive agility performance indexes."
    }
  ];

  // Tailor based on category keywords matching goals
  if (lowercaseGoals.includes("fit") || lowercaseGoals.includes("run") || lowercaseGoals.includes("sport") || lowercaseGoals.includes("body") || lowercaseGoals.includes("gym")) {
    fallbacks[0] = {
      title: "Target Cardiorespiratory Conditioning Session",
      description: "Complete 30 minutes of high-intensity aerobic exercise, stretching, or heavy compound weights. Record starting/ending metrics.",
      category: "fitness",
      difficulty: "medium",
      estimatedMinutes: 30,
      expAward: 40,
      rationale: "Boosts physical output directly aligning with athletic performance markers."
    };
  } else if (lowercaseGoals.includes("code") || lowercaseGoals.includes("web") || lowercaseGoals.includes("program") || lowercaseGoals.includes("tech") || lowercaseGoals.includes("study") || lowercaseGoals.includes("learn")) {
    fallbacks[0] = {
      title: "Codebase Calibration Sprint",
      description: "Refactor a tricky logic block or design schema in your codebase. Verify type alignments and perform modular testing.",
      category: "learning",
      difficulty: "medium",
      estimatedMinutes: 35,
      expAward: 30,
      rationale: "Custom engineered to target rapid technical proficiency and software construction gains."
    };
  }

  return { suggestions: fallbacks };
}

// -------------------------------------------------------------
// CHECK YOUTUBE VIDEO/PLAYLIST AVAILABILITY SIGNATURES
// -------------------------------------------------------------
export async function checkYoutubeAvailability(embedId: string): Promise<{ available: boolean }> {
  try {
    const res = await safeFetch(`/api/youtube/check?id=${encodeURIComponent(embedId)}`);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Fail silently, assume available on offline context so user doesn't get blocked
  }
  return { available: true };
}
