import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Users, 
  Flame, 
  Globe, 
  Trophy, 
  Sparkles, 
  Plus, 
  UserPlus, 
  Share2, 
  Search, 
  Compass, 
  Bookmark, 
  CheckCircle2, 
  ShieldAlert,
  Terminal,
  Activity
} from "lucide-react";
import { Bloodline, Rank, TaskCategory } from "../types";

interface BloodlinesClanPortalProps {
  bloodlines: Bloodline[];
  currentUserName: string;
  currentUserPoints: number;
  currentUserRank: Rank;
  currentUserStreak: number;
  isOnline: boolean;
  onCreateClan: (name: string, motto: string, focusGoal: string) => void;
  onJoinClan: (clanId: string) => void;
  onRecruitPeer: (clanId: string) => void;
}

export default function BloodlinesClanPortal({
  bloodlines,
  currentUserName,
  currentUserPoints,
  currentUserRank,
  currentUserStreak,
  isOnline,
  onCreateClan,
  onJoinClan,
  onRecruitPeer
}: BloodlinesClanPortalProps) {
  const [activeTab, setActiveTab] = useState<"clans" | "create">("clans");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Custom states for creating
  const [newName, setNewName] = useState("");
  const [newMotto, setNewMotto] = useState("");
  const [newFocus, setNewFocus] = useState("");

  const joinedClan = bloodlines.find((b) => 
    b.members.some((m) => m.name.toLowerCase() === currentUserName.trim().toLowerCase())
  );

  // Filtered list of clans
  const filteredClans = bloodlines
    .filter((b) => b.name.toLowerCase().includes(searchQuery.toLowerCase()) || b.focusGoal.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateClan(newName, newMotto, newFocus);
    // Reset fields
    setNewName("");
    setNewMotto("");
    setNewFocus("");
    setActiveTab("clans");
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-zinc-900 pb-4 gap-4">
        <div>
          <h2 className="text-sm font-mono font-bold tracking-widest text-[#f3f4f6] uppercase flex items-center gap-2">
            <Users size={16} className="text-cyan-400" />
            Operator Bloodlines & Focus Clans
          </h2>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            Forge unbreakable accountability pacts. Align with players pursuing parallel cognitive missions, and climb the collective clan leaderboard.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-none">
          <button
            onClick={() => setActiveTab("clans")}
            className={`px-3.5 py-1.5 rounded text-[10px] uppercase font-mono tracking-wider border cursor-pointer ${
              activeTab === "clans"
                ? "bg-cyan-950/20 border-cyan-500/40 text-cyan-400"
                : "bg-[#0b0c10] border-zinc-900 text-zinc-400 hover:text-zinc-205"
            }`}
          >
            Explore Clans
          </button>
          <button
            onClick={() => setActiveTab("create")}
            className={`px-3.5 py-1.5 rounded text-[10px] uppercase font-mono tracking-wider border cursor-pointer ${
              activeTab === "create"
                ? "bg-cyan-950/20 border-cyan-500/40 text-cyan-400"
                : "bg-[#0b0c10] border-zinc-900 text-zinc-400 hover:text-zinc-205"
            }`}
          >
            Deploy New Bloodline
          </button>
        </div>
      </div>

      {/* Offline sync banner */}
      <div className="bg-[#0c0d10] border border-cyan-950/45 p-3 rounded-lg text-[11px] leading-relaxed text-cyan-500/90 flex gap-2.5 items-start">
        <Activity size={15} className="text-cyan-400 flex-none mt-0.5" />
        <div>
          <span className="font-bold uppercase font-mono">Telemetry Integrity Sync active:</span> As you complete tasks offline, your accumulated rank points increment dynamically. Your updated performance is safely backed up into local storage caching and instantly updates your Bloodline’s collective score, pushing standings updates to adjacent operator streams.
        </div>
      </div>

      {activeTab === "clans" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT COLUMN: Bloodlines Standings Leaderboard (Clans standings ladder) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 flex-1 flex flex-col min-h-[460px]">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-zinc-900 pb-3 mb-4 gap-3">
                <h3 className="text-xs uppercase tracking-widest font-mono text-zinc-400 flex items-center gap-2">
                  <Trophy size={14} className="text-amber-500" />
                  COGNITIVE CLAN STANDINGS
                </h3>
                
                {/* Search Bar */}
                <div className="relative w-full md:w-56 flex-none">
                  <Search size={11} className="absolute left-2.5 top-2.5 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search Bloodlines..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-black text-[10px] text-zinc-300 rounded pl-7 pr-2 py-1.5 border border-zinc-900 focus:border-cyan-500/40 focus:outline-none"
                  />
                </div>
              </div>

              {/* Clan Stair List */}
              <div className="flex-1 overflow-y-auto space-y-3 max-h-[420px] pr-1.5 style-scrollbar">
                {filteredClans.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-650 font-mono text-xs">
                    No matching Bloodlines recognized. Create one to claim the top tier roster!
                  </div>
                ) : (
                  filteredClans.map((clan, idx) => {
                    const isMember = clan.members.some((m) => m.name.toLowerCase() === currentUserName.trim().toLowerCase());
                    return (
                      <div
                        key={clan.id}
                        className={`p-4 rounded border transition-all ${
                          isMember
                            ? "bg-cyan-950/15 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.1)]"
                            : "bg-zinc-950/70 border-zinc-900 hover:border-zinc-800"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            {/* Rank Standing medallion */}
                            <span className={`w-6 h-6 rounded flex items-center justify-center font-mono font-bold text-xs ${
                              idx === 0 ? "bg-amber-500 text-black" :
                              idx === 1 ? "bg-slate-300 text-black" :
                              idx === 2 ? "bg-amber-800 text-white" :
                              "bg-zinc-900 border border-zinc-800 text-zinc-500"
                            }`}>
                              {idx + 1}
                            </span>

                            <div className="space-y-1">
                              <h4 className="text-xs font-semibold text-zinc-200 uppercase tracking-tight flex items-center gap-2">
                                {clan.name}
                                {isMember && (
                                  <span className="bg-cyan-500 text-black text-[7px] font-bold px-1 rounded uppercase tracking-[0.05em]">Joined</span>
                                )}
                              </h4>
                              <p className="text-[10px] text-zinc-400 italic">"{clan.motto}"</p>
                              <div className="flex flex-wrap items-center gap-2 text-[9px] text-zinc-500 leading-none pt-1">
                                <span className="bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-900 border-b-2 text-zinc-400">{clan.members.length} Members</span>
                                <span>•</span>
                                <span className="text-zinc-500">Focus: {clan.focusGoal}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right flex-none space-y-1.5">
                            <div className="font-mono text-cyan-400 text-xs font-bold">{clan.totalPoints} RP</div>
                            {!isMember && (
                              <button
                                onClick={() => onJoinClan(clan.id)}
                                className="px-2 py-0.5 text-[8px] font-mono hover:bg-cyan-400 border hover:border-cyan-400 bg-transparent text-zinc-400 hover:text-black uppercase tracking-wider rounded transition-all cursor-pointer"
                              >
                                Join Clan
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Active Clan Hub & Internal Leaderboard */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            {joinedClan ? (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 flex flex-col justify-between min-h-[460px]">
                <div className="space-y-4">
                  <div className="border-b border-zinc-900 pb-3 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] font-mono text-cyan-500 uppercase tracking-widest">ACTIVE BLOODLINE</span>
                      <h3 className="text-sm font-semibold text-zinc-200 mt-0.5 uppercase tracking-tight">{joinedClan.name}</h3>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-mono text-zinc-500 block">CLAN SUM POINTS</span>
                      <span className="font-mono text-cyan-400 font-bold text-xs">{joinedClan.totalPoints} PTS</span>
                    </div>
                  </div>

                  {/* Clan Summary Stats */}
                  <div className="grid grid-cols-2 gap-3.5 bg-zinc-950/40 p-3 rounded border border-zinc-900/60 text-xs">
                    <div>
                      <span className="text-zinc-500 text-[9px] font-mono uppercase block">CLAN MEMBER CORE</span>
                      <span className="text-[#f3f4f6] font-mono font-bold text-sm mt-0.5">{joinedClan.members.length} operators</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 text-[9px] font-mono uppercase block">ALIGNMENT INITIATIVE</span>
                      <span className="text-zinc-300 font-medium truncate block max-w-[140px] mt-0.5" title={joinedClan.focusGoal}>
                        {joinedClan.focusGoal}
                      </span>
                    </div>
                  </div>

                  {/* Internal Clan Leaderboard List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-zinc-950 pb-2">
                      <h4 className="text-[10px] font-mono text-zinc-500 uppercase font-bold tracking-widest flex items-center gap-1.5">
                        <Terminal size={11} />
                        INTERNAL CLAN ROSTER
                      </h4>
                      <span className="text-[9px] font-mono text-zinc-500 uppercase">Rank Points List</span>
                    </div>

                    <div className="space-y-2 max-h-[220px] overflow-y-auto style-scrollbar">
                      {joinedClan.members
                        .sort((a, b) => b.rankPoints - a.rankPoints)
                        .map((mbr, mIdx) => {
                          const isCurrentUser = mbr.name.toLowerCase() === currentUserName.trim().toLowerCase();
                          return (
                            <div 
                              key={mbr.name}
                              className={`p-2 rounded text-[11px] flex items-center justify-between gap-3 ${
                                isCurrentUser 
                                  ? "bg-cyan-950/20 border border-cyan-500/25 text-cyan-400"
                                  : "bg-zinc-950/20 border border-zinc-900/30 text-zinc-400"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-mono text-zinc-500">#{mIdx + 1}</span>
                                <div className="space-y-0.5">
                                  <p className="font-mono font-bold leading-none flex items-center gap-1">
                                    {mbr.name}
                                    {isCurrentUser && <span className="bg-cyan-500 text-black text-[6.5px] font-bold px-0.5 rounded uppercase font-sans">You</span>}
                                  </p>
                                  <span className="text-[8.5px] text-zinc-500 uppercase font-bold block">{mbr.rank}</span>
                                </div>
                              </div>

                              <div className="text-right flex-none">
                                <span className="font-mono block text-zinc-200 font-bold text-[10px]">{mbr.rankPoints} RP</span>
                                <span className="text-orange-500/95 font-mono text-[8px] block flex items-center justify-end gap-0.5">
                                  <Flame size={8} />
                                  {mbr.streak}d
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>

                {/* Clan actions */}
                <div className="pt-4 border-t border-zinc-900 mt-4">
                  <button
                    onClick={() => onRecruitPeer(joinedClan.id)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-cyan-950/40 hover:bg-cyan-900/30 border border-cyan-500/55 text-cyan-400 hover:text-cyan-300 font-mono text-[10px] font-medium uppercase tracking-wider transition-all cursor-pointer"
                  >
                    <UserPlus size={13} />
                    RECRUIT SIMILAR GOALS PARTNER
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 min-h-[460px] flex flex-col items-center justify-center text-center">
                <Compass size={36} className="text-zinc-650 mb-3" />
                <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-400">UNALLIED OPERATOR DETECTED</h4>
                <p className="text-[11px] text-zinc-500 max-w-[240px] mt-2 leading-relaxed">
                  You are not currently enrolled inside a Bloodline network. Align with competitive players to share accountability streams and challenge elite collectives!
                </p>
                <div className="mt-4 flex flex-col w-full gap-2 px-6">
                  <button
                    onClick={() => onJoinClan(bloodlines[0]?.id)}
                    className="w-full px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-[10px] rounded uppercase font-mono tracking-widest text-[#f3f4f6] font-medium border border-zinc-800 transition-colors cursor-pointer"
                  >
                    Auto-Join Elite "Code Siphoners"
                  </button>
                  <button
                    onClick={() => setActiveTab("create")}
                    className="w-full px-4 py-2 bg-cyan-950/20 hover:bg-cyan-900/15 text-[10px] rounded uppercase font-mono tracking-widest text-cyan-400 font-medium border border-cyan-500/35 transition-colors cursor-pointer"
                  >
                    Establish Personal Clan 
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* Create Bloodline Clan form */
        <div className="max-w-xl mx-auto bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6">
          <div className="flex items-center gap-2 border-b border-zinc-900 pb-3 mb-4">
            <Plus className="text-cyan-400" size={15} />
            <h3 className="text-xs uppercase tracking-widest font-mono text-zinc-300">DEPLOY OPERATOR COGNITIVE CLAN</h3>
          </div>

          <form onSubmit={handleCreateSubmit} className="space-y-4 font-sans text-xs">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono text-zinc-550 uppercase">BLOODLINE CLAN NAME</label>
              <input
                type="text"
                required
                maxLength={24}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Algorithmic Titans"
                className="w-full bg-black text-zinc-200 rounded px-3 py-2 border border-zinc-900 focus:border-cyan-500/50 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono text-zinc-550 uppercase">CLAN CORE MOTTO / PHILOSOPHY</label>
              <input
                type="text"
                maxLength={60}
                value={newMotto}
                onChange={(e) => setNewMotto(e.target.value)}
                placeholder="e.g. Relentless incremental evolution."
                className="w-full bg-black text-zinc-300 rounded px-3 py-2 border border-zinc-900 focus:border-cyan-500/50 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono text-zinc-550 uppercase">SHARED FOCUS MISSION</label>
              <input
                type="text"
                maxLength={50}
                value={newFocus}
                onChange={(e) => setNewFocus(e.target.value)}
                placeholder="e.g. LeetCode algorithms and mechanical engineering"
                className="w-full bg-black text-zinc-350 rounded px-3 py-2 border border-zinc-900 focus:border-cyan-500/50 focus:outline-none"
              />
            </div>

            <div className="pt-3 flex gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("clans")}
                className="flex-1 py-2.5 rounded bg-[#111216] border border-zinc-800 text-[10px] font-mono uppercase tracking-widest text-zinc-450 hover:bg-zinc-850 cursor-pointer"
              >
                Abort
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black text-[10px] font-mono uppercase font-bold tracking-widest transition-all cursor-pointer"
              >
                Launch Alliance Channel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
