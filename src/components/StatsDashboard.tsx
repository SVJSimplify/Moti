import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  TrendingUp, 
  TrendingDown, 
  Flame, 
  Award, 
  History, 
  Clock, 
  Zap, 
  AlertTriangle,
  Play,
  Trophy,
  Users
} from "lucide-react";
import { UserStats, HistoryEvent, Rank, LeaderboardPlayer } from "../types";

interface StatsDashboardProps {
  stats: UserStats;
  history: HistoryEvent[];
  onTriggerDecayCheck: () => void;
  onSimulateInactivity: () => void;
  leaderboard: LeaderboardPlayer[];
}

export default function StatsDashboard({ 
  stats, 
  history, 
  onTriggerDecayCheck, 
  onSimulateInactivity,
  leaderboard
}: StatsDashboardProps) {

  const [rightPanelTab, setRightPanelTab] = useState<"leaderboard" | "ledger">("leaderboard");

  // Map Rank to display styling
  const rankMetadata = (rank: Rank) => {
    switch (rank) {
      case Rank.SLATE:
        return { label: "SLATE CORE", bg: "bg-neutral-900/40", border: "border-neutral-800", text: "text-neutral-400", pointMin: 0, pointMax: 99 };
      case Rank.BRONZE:
        return { label: "BRONZE VANGUARD", bg: "bg-[#7c2d12]/10", border: "border-[#7c2d12]/30", text: "text-[#fdba74]", pointMin: 100, pointMax: 299 };
      case Rank.CHROMIUM:
        return { label: "CHROMIUM SENTINEL", bg: "bg-cyan-950/20", border: "border-cyan-800/30", text: "text-cyan-400", pointMin: 300, pointMax: 599 };
      case Rank.TITANIUM:
        return { label: "TITANIUM GUARDIAN", bg: "bg-indigo-950/20", border: "border-indigo-800/30", text: "text-indigo-400", pointMin: 600, pointMax: 999 };
      case Rank.CARBON:
        return { label: "CARBON OVERLORD", bg: "bg-fuchsia-950/20", border: "border-[#86198f]/30", text: "text-fuchsia-400", pointMin: 1000, pointMax: 1499 };
      case Rank.APEX:
        return { label: "APEX DOMINATOR", bg: "bg-rose-950/20", border: "border-rose-800/30", text: "text-rose-400", pointMin: 1500, pointMax: 5000 };
    }
  };

  const meta = rankMetadata(stats.rank);
  
  // Calculate relative progress inside current rank bracket
  const totalRankCapacity = meta.pointMax - meta.pointMin + 1;
  const currentRankProgress = Math.max(0, stats.rankPoints - meta.pointMin);
  const rankPercent = Math.min(100, Math.floor((currentRankProgress / totalRankCapacity) * 100));

  const expPercent = Math.min(100, Math.floor((stats.exp / stats.expNeeded) * 100));

  return (
    <div id="stats_dashboard" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Current standing and major level metrics */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
              <span className="text-[9px] uppercase tracking-widest font-mono text-cyan-400">ACTIVE COGNITION</span>
            </div>
          </div>

          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-2 font-mono">ACCOUNTABILITY SECTOR</p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-light tracking-tight text-white">{meta.label}</span>
                <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono text-[9px] rounded uppercase">
                  GRADE {Math.floor(stats.rankPoints / 100) + 1}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-sans mt-2 max-w-md">
                Earn EXP and maintain activity checkpoints to advance through material ranks. Inactivity of 24h triggers automated rank point erosion.
              </p>
            </div>
            
            <div className="text-right leading-none space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500">RANK POSITION MATCH</span>
              <p className="text-3xl font-mono text-white tracking-tighter">
                {stats.rankPoints} <span className="text-xs text-zinc-500 font-sans font-normal lowercase">points</span>
              </p>
            </div>
          </div>

          {/* Rank Points Progression Bar */}
          <div className="mt-8 space-y-2">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400">
              <span className="uppercase">Bracket Progression</span>
              <span>{stats.rankPoints} / {meta.pointMax} PTS ({rankPercent}%)</span>
            </div>
            <div className="h-1.5 w-full bg-zinc-900/60 rounded-full overflow-hidden border border-zinc-900">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${rankPercent}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-cyan-600 to-indigo-500 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
              />
            </div>
          </div>

          {/* Level EXP Progression Bar */}
          <div className="mt-5 space-y-2 border-t border-zinc-900/60 pt-4">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400">
              <span className="uppercase flex items-center gap-1">
                <Zap size={11} className="text-cyan-400" />
                SYSTEM LEVEL {stats.level}
              </span>
              <span>{stats.exp} / {stats.expNeeded} EXP ({expPercent}%)</span>
            </div>
            <div className="h-1.5 w-full bg-zinc-900/60 rounded-full overflow-hidden border border-zinc-900">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${expPercent}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Action Metrics & Simulator Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Consistency Counter card */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[10px] uppercase font-mono tracking-widest text-zinc-500">CONSISTENCY CYCLE</p>
              <h4 className="text-xl font-light text-white tracking-tight flex items-center gap-1.5">
                <Flame size={16} className="text-orange-500" />
                {stats.dailyStreak} Day Active Streak
              </h4>
              <p className="text-[11px] text-zinc-500 font-sans">
                Last checked cycle: <span className="font-mono text-neutral-300">{stats.lastActiveDate || "Never"}</span>
              </p>
            </div>
          </div>

          {/* Sandbox Controls for testing promotions & demotions */}
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 space-y-3">
            <p className="text-[10px] uppercase font-mono tracking-widest text-[#fbbf24] flex items-center gap-1.5 font-bold">
              <AlertTriangle size={12} />
              SANDBOX SIMULATION MODULE
            </p>
            <p className="text-[11px] text-zinc-500">
              Since ranks decline with 24h inactivity, trigger simulation handles directly to audit performance decay.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                id="audit_decay_btn"
                onClick={onTriggerDecayCheck}
                className="flex-1 py-2 px-3 border border-zinc-800 hover:border-zinc-700 bg-zinc-950 hover:bg-zinc-900 text-zinc-300 font-mono text-[9px] uppercase tracking-wider transition-colors duration-200"
              >
                CHECK DECAY
              </button>
              <button
                id="sim_decay_btn"
                onClick={onSimulateInactivity}
                className="flex-1 py-2 px-3 border border-rose-950/40 hover:border-rose-800/40 bg-rose-950/20 hover:bg-rose-900/20 text-rose-400 font-mono text-[9px] uppercase tracking-wider transition-colors duration-200"
              >
                SIMULATE 24H GAP
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Rank Projection and Ledger logs */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        {/* Rank Projection card */}
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-6 space-y-6">
          <h3 className="text-xs uppercase tracking-widest font-display text-zinc-500">Rank Structure</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs pb-1.5 border-b border-zinc-900">
              <span className="text-zinc-500 font-mono">Current Points</span>
              <span className="text-white font-mono font-bold">{stats.rankPoints}</span>
            </div>

            {/* Threshold alerts */}
            {stats.rank !== Rank.APEX ? (
              <div className="p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-lg text-xs flex flex-col gap-1">
                <span className="text-indigo-400 font-mono text-[10px] uppercase tracking-wider font-semibold">Promotion Gateway</span>
                <p className="text-zinc-400 leading-relaxed text-[11px]">
                  Gain <strong className="text-white">{(meta.pointMax + 1) - stats.rankPoints} Rank Points</strong> to breakthrough to the next level grade.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-amber-950/20 border border-amber-900/30 rounded-lg text-xs flex flex-col gap-1">
                <span className="text-amber-500 font-mono text-[10px] uppercase tracking-wider font-semibold">Apex Dominator Elite</span>
                <p className="text-zinc-400 leading-relaxed text-[11px]">
                  You have unlocked the highest grade. Advance to absolute supremacy.
                </p>
              </div>
            )}

            {/* Demotion Alert indicator */}
            {stats.rank !== Rank.SLATE && (
              <div className="p-3 bg-rose-950/15 border border-rose-950/30 rounded-lg text-xs flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-rose-500 font-mono text-[10px] uppercase tracking-wider font-semibold">Demotion Trapdoor</span>
                  <span className="text-[9px] text-zinc-600 font-mono">Active</span>
                </div>
                <p className="text-zinc-400 leading-relaxed text-[11px]">
                  Demotion warning triggers if rank score drops below <strong className="text-rose-400">{meta.pointMin} points</strong>. Active task compliance prevents this.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Ledger checklist logs history & Leaderboard Ladder tabs */}
        <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-5 flex-1 flex flex-col min-h-[340px]">
          {/* Section Headers Toggles */}
          <div className="flex items-center border-b border-zinc-900 pb-3 mb-4 gap-2">
            <button
              onClick={() => setRightPanelTab("leaderboard")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-1 text-[10px] font-mono tracking-wider transition-all border ${
                rightPanelTab === "leaderboard"
                  ? "bg-zinc-900 border-zinc-800 text-cyan-400 font-bold"
                  : "bg-transparent border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Trophy size={12} />
              COGNITIVE LADDER
            </button>
            <button
              onClick={() => setRightPanelTab("ledger")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-1 text-[10px] font-mono tracking-wider transition-all border ${
                rightPanelTab === "ledger"
                  ? "bg-zinc-900 border-zinc-800 text-cyan-400 font-bold"
                  : "bg-transparent border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <History size={12} />
              ACTIVITY LEDGER
            </button>
          </div>

          {rightPanelTab === "leaderboard" ? (
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[310px] pr-1.5 style-scrollbar">
              {leaderboard.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-3 text-zinc-650 font-mono text-xs">
                  Leaderboard systems offline. Create an operator index profile.
                </div>
              ) : (
                leaderboard.map((player, index) => {
                  const isUser = player.isCurrentUser;
                  const rankColors = (r: Rank) => {
                    switch (r) {
                      case Rank.APEX: return "text-rose-400";
                      case Rank.CARBON: return "text-fuchsia-400";
                      case Rank.TITANIUM: return "text-indigo-400";
                      case Rank.CHROMIUM: return "text-cyan-400";
                      case Rank.BRONZE: return "text-amber-500";
                      default: return "text-neutral-500";
                    }
                  };
                  return (
                    <div 
                      key={player.name}
                      className={`p-3 rounded border text-[11px] flex items-center justify-between gap-3 transition-all ${
                        isUser 
                          ? "bg-cyan-950/20 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.15)]"
                          : "bg-zinc-950/60 border-zinc-900/60 hover:border-zinc-800"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[9px] ${
                          index === 0 ? "bg-amber-500 text-black font-extrabold" :
                          index === 1 ? "bg-slate-300 text-black font-extrabold" :
                          index === 2 ? "bg-amber-700/80 text-white font-extrabold" :
                          "bg-zinc-900 border border-zinc-800 text-zinc-500"
                        }`}>
                          {index + 1}
                        </span>
                        
                        <div className="space-y-0.5">
                          <p className={`font-mono font-semibold flex items-center gap-1 leading-none ${isUser ? "text-cyan-400" : "text-zinc-200"}`}>
                            {player.name}
                            {isUser && <span className="bg-cyan-500 text-black text-[7.5px] font-bold px-1 rounded uppercase tracking-[0.05em]">YOU</span>}
                          </p>
                          <div className="flex items-center gap-1 text-[8.5px] text-zinc-500 leading-none">
                            <span className={`uppercase font-semibold ${rankColors(player.rank)}`}>{player.rank}</span>
                            <span>•</span>
                            <span className="text-orange-500/90 font-mono">Streak: {player.streak}d</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex-none space-y-1">
                        <div className="font-mono text-white text-xs font-bold leading-none">{player.rankPoints} PTS</div>
                        <span className={`inline-block text-[8px] font-mono leading-none px-1 py-0.5 rounded border uppercase tracking-wider ${
                          player.status === "ACTIVE Focus" 
                            ? "bg-cyan-950/45 border-cyan-500/25 text-cyan-400 animate-pulse"
                            : player.status === "ONLINE"
                            ? "bg-emerald-950/30 border-emerald-900/30 text-emerald-400"
                            : "bg-neutral-900/40 border-neutral-800 text-neutral-500"
                        }`}>
                          {player.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[310px] pr-1.5 style-scrollbar">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-3 text-zinc-600 font-mono text-xs">
                  No ledger logs recorded. Start focus on outstanding task objectives.
                </div>
              ) : (
                history.map((event) => (
                  <div 
                    key={event.id}
                    className="text-[11px] border-b border-zinc-900/80 pb-2.5 flex items-start justify-between gap-3.5"
                  >
                    <div className="space-y-1">
                      <p className="text-zinc-300 font-medium leading-normal">{event.title}</p>
                      <p className="text-zinc-650 text-[9px] font-mono">{new Date(event.timestamp).toLocaleTimeString()}</p>
                    </div>
                    
                    <div className="text-right flex-none">
                      {event.expGained ? (
                        <span className="text-emerald-400 font-mono block">+{event.expGained} EXP</span>
                      ) : null}
                      {event.rankPointsDelta > 0 ? (
                        <span className="text-cyan-400 font-mono text-[9px] block">+{event.rankPointsDelta} RP</span>
                      ) : event.rankPointsDelta < 0 ? (
                        <span className="text-rose-500 font-mono text-[9px] block">{event.rankPointsDelta} RP</span>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
