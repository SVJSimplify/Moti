export enum Rank {
  SLATE = "Slate",
  BRONZE = "Bronze",
  CHROMIUM = "Chromium",
  TITANIUM = "Titanium",
  CARBON = "Carbon",
  APEX = "Apex"
}

export type TaskDifficulty = "easy" | "medium" | "hard" | "epic";

export type TaskCategory = "work" | "fitness" | "health" | "learning" | "finance" | "other";

export interface TaskVerificationLog {
  proofDescription: string;
  verifiedAt: string;
  verified: boolean;
  rating: number;        // 0-100 indicating quality & authenticity
  expMultiplier: number; // 0.0 - 1.5
  feedback: string;
  detectedAIGeneratorActive?: boolean; // Holds true if AI generation or humanization is detected
  aiDetectionScore?: number;           // Calculated confidence rating (0-100%)
  aiReasoning?: string;               // Explanation of why it was flagged as AI
  isDisputed?: boolean;               // True if user disputed a false-positive and overrode it
  userDisputeFeedback?: string;       // User's provided feedback explaining why they override
}

export interface FocusSession {
  startTime: string;      // ISO Date
  lastCheckInTime: string; // ISO Date
  accumulatedFocusMs: number;
  checksRequired: number;     // Number of random check-ins required
  checksCompleted: number;    // Number of random check-ins completed
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  dateCreated: string;
  status: "unstarted" | "doing" | "verifying" | "completed" | "failed";
  focusSession?: FocusSession;
  verificationLog?: TaskVerificationLog;
  qualityScore?: number; // 0-100 blueprint integrity level
  workstationUrl?: string; // Optional embedded workstation url
}

export interface UserStats {
  level: number;
  exp: number;
  expNeeded: number;
  rank: Rank;
  rankPoints: number;     // Holds the exact ladder rank score
  dailyStreak: number;
  lastActiveDate: string;  // YYYY-MM-DD format
  totalCompletedTasks: number;
  totalFocusMinutes: number;
  lastDecayCheckTime: number; // Timestamp of last check for inactivity decay
  dailyTasks?: DailyTask[];  // Caches daily tasks for the current day
}

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  expReward: number;
  rpReward: number;
  completed: boolean;
  progress: number;
  target: number;
  type: "focus_minutes" | "complete_count" | "high_rating" | "pass_check";
}

export interface LeaderboardPlayer {
  name: string;
  rankPoints: number;
  rank: Rank;
  isCurrentUser?: boolean;
  avatarColor: string;
  status: "ONLINE" | "OFFLINE" | "ACTIVE Focus";
  streak: number;
}

export interface BloodlineMember {
  name: string;
  rankPoints: number;
  rank: Rank;
  isCurrentUser?: boolean;
  avatarColor: string;
  streak: number;
  joinedAt: string;
}

export interface Bloodline {
  id: string;
  name: string;
  motto: string;
  focusGoal: string;
  totalPoints: number;
  members: BloodlineMember[];
  createdBy: string;
  dateCreated: string;
}


export interface HistoryEvent {
  id: string;
  timestamp: string;
  type: "task_completed" | "rank_change" | "streak_loss" | "decay_event" | "focus_session" | "check_failed" | "user_override";
  title: string;
  description: string;
  expGained?: number;
  rankPointsDelta: number;
}

export interface UserSession {
  name: string;
  age: number;
  goals: string;
  signupTime: string;
  secureToken: string;
  passcode: string;
  email?: string;
}
