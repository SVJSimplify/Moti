import { Bloodline, BloodlineMember, Rank } from "../types";

const SEED_BLOODLINES: Bloodline[] = [
  {
    id: "bloodline-code-siphoners",
    name: "Code Siphoners",
    motto: "Transcend the limits of compilers and kernels.",
    focusGoal: "Cybersecurity, reverse engineering, and assembly micro-tasks.",
    totalPoints: 3450,
    createdBy: "Aero_Cognitive",
    dateCreated: "2026-05-10T12:00:00Z",
    members: [
      {
        name: "Aero_Cognitive",
        rankPoints: 1240,
        rank: Rank.CARBON,
        avatarColor: "from-purple-500 to-indigo-505",
        streak: 14,
        joinedAt: "2026-05-10T12:05:00Z"
      },
      {
        name: "Sec_Anarchist",
        rankPoints: 512,
        rank: Rank.CHROMIUM,
        avatarColor: "from-cyan-500 to-blue-500",
        streak: 8,
        joinedAt: "2026-05-11T09:30:00Z"
      },
      {
        name: "Cipher_Ghost",
        rankPoints: 1698,
        rank: Rank.TITANIUM,
        avatarColor: "from-teal-500 to-emerald-600",
        streak: 22,
        joinedAt: "2026-05-10T14:10:00Z"
      }
    ]
  },
  {
    id: "bloodline-kinetic-pulsers",
    name: "Kinetic Pulsers",
    motto: "Physical fortitude accelerates cognitive cadence.",
    focusGoal: "Daily high-intensity resistance workouts & metabolic runs.",
    totalPoints: 2150,
    createdBy: "Stamina_Core",
    dateCreated: "2026-05-12T04:20:00Z",
    members: [
      {
        name: "Stamina_Core",
        rankPoints: 240,
        rank: Rank.BRONZE,
        avatarColor: "from-amber-500 to-orange-500",
        streak: 3,
        joinedAt: "2026-05-12T04:30:00Z"
      },
      {
        name: "Zero_Lapse",
        rankPoints: 820,
        rank: Rank.TITANIUM,
        avatarColor: "from-pink-500 to-rose-500",
        streak: 5,
        joinedAt: "2026-05-13T10:15:00Z"
      },
      {
        name: "Volt_Mechanic",
        rankPoints: 1090,
        rank: Rank.CARBON,
        avatarColor: "from-yellow-400 to-amber-600",
        streak: 11,
        joinedAt: "2026-05-12T05:00:00Z"
      }
    ]
  },
  {
    id: "bloodline-neural-cartographers",
    name: "Neural Cartographers",
    motto: "Delineate the coordinates of human-machine intent.",
    focusGoal: "Continuous focus on model distillation and AI paper analysis.",
    totalPoints: 935,
    createdBy: "Operator_Kael",
    dateCreated: "2026-05-14T11:45:00Z",
    members: [
      {
        name: "Operator_Kael",
        rankPoints: 85,
        rank: Rank.SLATE,
        avatarColor: "from-slate-500 to-zinc-600",
        streak: 1,
        joinedAt: "2026-05-14T11:50:00Z"
      },
      {
        name: "Synaptic_Fray",
        rankPoints: 350,
        rank: Rank.BRONZE,
        avatarColor: "from-indigo-400 to-purple-600",
        streak: 4,
        joinedAt: "2026-05-15T02:00:00Z"
      },
      {
        name: "Tensor_Flow",
        rankPoints: 500,
        rank: Rank.CHROMIUM,
        avatarColor: "from-rose-500 to-orange-500",
        streak: 7,
        joinedAt: "2026-05-14T18:20:00Z"
      }
    ]
  }
];

/**
 * Loads list of Bloodlines from localStorage or seeds defaults if empty.
 */
export function getBloodlines(): Bloodline[] {
  const stored = localStorage.getItem("velocity_bloodlines_data");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // safe fallback
    }
  }
  localStorage.setItem("velocity_bloodlines_data", JSON.stringify(SEED_BLOODLINES));
  return SEED_BLOODLINES;
}

/**
 * Saves current array of Bloodlines back to localStorage.
 */
export function saveBloodlines(bloodlines: Bloodline[]): void {
  localStorage.setItem("velocity_bloodlines_data", JSON.stringify(bloodlines));
}

/**
 * Refreshes member details of the current user inside any bloodlines they belong to.
 * This guarantees points are dynamically synched during live sessions.
 */
export function updateCurrentUserInClans(
  bloodlines: Bloodline[],
  currentUserName: string,
  userPoints: number,
  userRank: Rank,
  userStreak: number
): Bloodline[] {
  const updated = bloodlines.map((b) => {
    let userFound = false;
    const nextMembers = b.members.map((mbr) => {
      if (mbr.name.toLowerCase() === currentUserName.trim().toLowerCase()) {
        userFound = true;
        return {
          ...mbr,
          rankPoints: userPoints,
          rank: userRank,
          streak: userStreak
        };
      }
      return mbr;
    });

    if (userFound) {
      // Recalculate combined clan sum points
      const totalPoints = nextMembers.reduce((acc, m) => acc + m.rankPoints, 0);
      return {
        ...b,
        members: nextMembers,
        totalPoints
      };
    }
    return b;
  });

  saveBloodlines(updated);
  return updated;
}

/**
 * Creates a brand new Bloodline clan and automatically enrolls the creator.
 */
export function createBloodline(
  name: string,
  motto: string,
  focusGoal: string,
  creatorName: string,
  creatorPoints: number,
  creatorRank: Rank,
  creatorStreak: number
): Bloodline {
  const bloodlines = getBloodlines();

  const newClan: Bloodline = {
    id: `bloodline-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim(),
    motto: motto.trim() || "Accountability in high cadence.",
    focusGoal: focusGoal.trim() || "General high-quality focus calibrations.",
    totalPoints: creatorPoints,
    createdBy: creatorName,
    dateCreated: new Date().toISOString(),
    members: [
      {
        name: creatorName,
        rankPoints: creatorPoints,
        rank: creatorRank,
        avatarColor: "from-teal-400 to-emerald-400 animate-pulse",
        streak: creatorStreak,
        joinedAt: new Date().toISOString(),
        isCurrentUser: true
      }
    ]
  };

  const nextBloodlines = [newClan, ...bloodlines];
  saveBloodlines(nextBloodlines);
  return newClan;
}

/**
 * Enrolls a user into an existing Bloodline.
 */
export function joinBloodline(
  clanId: string,
  currentUserName: string,
  creatorPoints: number,
  creatorRank: Rank,
  creatorStreak: number
): Bloodline[] {
  const bloodlines = getBloodlines();
  const userNameClean = currentUserName.trim();

  const next = bloodlines.map((b) => {
    // Remove user first from all other bloodlines to keep single active clan loyalty!
    const cleanMembers = b.members.filter((m) => m.name.toLowerCase() !== userNameClean.toLowerCase());
    let updatedMembers = [...cleanMembers];

    if (b.id === clanId) {
      updatedMembers.push({
        name: userNameClean,
        rankPoints: creatorPoints,
        rank: creatorRank,
        avatarColor: "from-teal-400 to-emerald-400 animate-pulse",
        streak: creatorStreak,
        joinedAt: new Date().toISOString(),
        isCurrentUser: true
      });
    }

    const totalPoints = updatedMembers.reduce((acc, m) => acc + m.rankPoints, 0);
    return {
      ...b,
      members: updatedMembers,
      totalPoints
    };
  });

  saveBloodlines(next);
  return next;
}

/**
 * Add simulated study cohort members (similar focus objectives) to a custom created Bloodline
 */
export function inviteSimulatedMemberToClan(clanId: string): Bloodline[] {
  const bloodlines = getBloodlines();
  
  const potentialInvites = [
    { name: "Vapor_Trail", points: 380, rank: Rank.BRONZE, color: "from-slate-400 to-blue-400", streak: 4 },
    { name: "Core_Dumper", points: 720, rank: Rank.TITANIUM, color: "from-rose-500 to-purple-500", streak: 6 },
    { name: "Clock_Cycler", points: 1450, rank: Rank.CARBON, color: "from-yellow-400 to-indigo-500", streak: 12 },
    { name: "Sincere_Pulse", points: 180, rank: Rank.BRONZE, color: "from-green-400 to-cyan-500", streak: 2 },
    { name: "Latent_State", points: 950, rank: Rank.TITANIUM, color: "from-teal-500 to-violet-600", streak: 10 }
  ];

  const next = bloodlines.map((b) => {
    if (b.id === clanId) {
      // Find a member name that is not already in the group
      const existingNames = b.members.map((m) => m.name.toLowerCase());
      const available = potentialInvites.filter((p) => !existingNames.includes(p.name.toLowerCase()));

      if (available.length > 0) {
        const selected = available[Math.floor(Math.random() * available.length)];
        const nextMembers = [
          ...b.members,
          {
            name: selected.name,
            rankPoints: selected.points,
            rank: selected.rank,
            avatarColor: selected.color,
            streak: selected.streak,
            joinedAt: new Date().toISOString()
          }
        ];
        
        const totalPoints = nextMembers.reduce((acc, m) => acc + m.rankPoints, 0);
        return {
          ...b,
          members: nextMembers,
          totalPoints
        };
      }
    }
    return b;
  });

  saveBloodlines(next);
  return next;
}
