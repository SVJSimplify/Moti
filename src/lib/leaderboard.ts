import { LeaderboardPlayer, Rank } from "../types";

const SIMULATED_COMPETITORS: LeaderboardPlayer[] = [
  {
    name: "Aero_Cognitive",
    rankPoints: 1240,
    rank: Rank.CARBON,
    avatarColor: "from-purple-500 to-indigo-505",
    status: "ACTIVE Focus",
    streak: 14
  },
  {
    name: "Sec_Anarchist",
    rankPoints: 510,
    rank: Rank.CHROMIUM,
    avatarColor: "from-cyan-500 to-blue-500",
    status: "ONLINE",
    streak: 8
  },
  {
    name: "Zero_Lapse",
    rankPoints: 820,
    rank: Rank.TITANIUM,
    avatarColor: "from-pink-500 to-rose-500",
    status: "OFFLINE",
    streak: 5
  },
  {
    name: "Stamina_Core",
    rankPoints: 240,
    rank: Rank.BRONZE,
    avatarColor: "from-amber-500 to-orange-500",
    status: "ACTIVE Focus",
    streak: 3
  },
  {
    name: "Operator_Kael",
    rankPoints: 85,
    rank: Rank.SLATE,
    avatarColor: "from-slate-500 to-zinc-600",
    status: "ONLINE",
    streak: 1
  }
];

/**
 * Initializes or loads the leaderboard from localStorage.
 * Combines the current user state dynamically into the ladder.
 */
export function getLeaderboardData(
  currentUserName: string,
  currentUserPoints: number,
  currentUserRank: Rank,
  currentUserStreak: number,
  isOnline: boolean
): LeaderboardPlayer[] {
  let list = [...SIMULATED_COMPETITORS];
  
  // Try loading saved simulator competitor data to make peer climbing progressive
  const storedPeers = localStorage.getItem("velocity_leaderboard_peers");
  if (storedPeers) {
    try {
      list = JSON.parse(storedPeers);
    } catch {
      // safe fallback
    }
  } else {
    // Save base peers
    localStorage.setItem("velocity_leaderboard_peers", JSON.stringify(list));
  }

  // Inject or merge current user
  const sanitizedUserName = (currentUserName || "Anonymous OP").trim();
  const filteredList = list.filter((p) => p.name.toLowerCase() !== sanitizedUserName.toLowerCase());

  const userPlayer: LeaderboardPlayer = {
    name: sanitizedUserName,
    rankPoints: currentUserPoints,
    rank: currentUserRank,
    isCurrentUser: true,
    avatarColor: "from-teal-400 to-emerald-400 animate-pulse",
    status: isOnline ? "ONLINE" : "OFFLINE",
    streak: currentUserStreak
  };

  const combined = [...filteredList, userPlayer];

  // Sort descending by rankPoints
  return combined.sort((a, b) => b.rankPoints - a.rankPoints);
}

/**
 * Periodically simulate slight progress by competitor peers to make the ladder feel organic and active
 */
export function simulateCompetitorUpdates(currentUserName: string): LeaderboardPlayer[] {
  const storedPeers = localStorage.getItem("velocity_leaderboard_peers");
  let list = [...SIMULATED_COMPETITORS];
  if (storedPeers) {
    try {
      list = JSON.parse(storedPeers);
    } catch {
      // safe fallback
    }
  }

  const updatedPeers = list.map((peer) => {
    // Skip updating in-memory copy of current user inside peers
    if (peer.name.toLowerCase() === currentUserName.trim().toLowerCase()) return peer;

    // 40% chance of gaining 5-15 rank points
    if (Math.random() < 0.4) {
      const increment = Math.floor(Math.random() * 11) + 5;
      const newPoints = peer.rankPoints + increment;
      
      // Upgrade rank if they crossed boundaries
      let targetRank = peer.rank;
      if (newPoints < 100) targetRank = Rank.SLATE;
      else if (newPoints < 300) targetRank = Rank.BRONZE;
      else if (newPoints < 600) targetRank = Rank.CHROMIUM;
      else if (newPoints < 1000) targetRank = Rank.TITANIUM;
      else if (newPoints < 1500) targetRank = Rank.CARBON;
      else targetRank = Rank.APEX;

      // Random status toggle
      const statuses: Array<LeaderboardPlayer["status"]> = ["ONLINE", "OFFLINE", "ACTIVE Focus"];
      const randStatus = statuses[Math.floor(Math.random() * statuses.length)];

      const randomStreakGrown = Math.random() < 0.25 ? peer.streak + 1 : peer.streak;

      return {
        ...peer,
        rankPoints: newPoints,
        rank: targetRank,
        status: randStatus,
        streak: randomStreakGrown
      };
    }
    return peer;
  });

  localStorage.setItem("velocity_leaderboard_peers", JSON.stringify(updatedPeers));
  return updatedPeers;
}
