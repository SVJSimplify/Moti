import React, { useState } from "react";
import { Sparkles, Loader2, ArrowRight, BookOpen, Target, Check, RefreshCw, Layers } from "lucide-react";
import { TaskCategory, TaskDifficulty, HistoryEvent, Task } from "../types";

interface AISuggestionsProps {
  userGoals: string;
  history: HistoryEvent[];
  currentTasks: Task[];
  onDeployTask: (title: string, description: string, category: TaskCategory, difficulty: TaskDifficulty) => void;
}

interface SuggestionItem {
  title: string;
  description: string;
  category: TaskCategory;
  difficulty: TaskDifficulty;
  estimatedMinutes: number;
  expAward: number;
  rationale: string;
}

export default function AISuggestions({
  userGoals,
  history,
  currentTasks,
  onDeployTask
}: AISuggestionsProps) {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deployedIndexes, setDeployedIndexes] = useState<number[]>([]);

  const fetchAISuggestions = async () => {
    setLoading(true);
    setError(null);
    setDeployedIndexes([]);
    try {
      const response = await fetch("/api/gemini/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goals: userGoals,
          history: history,
          currentTasks: currentTasks
        })
      });

      if (!response.ok) {
        throw new Error("Handshake connection refused by AI calibration core.");
      }

      const data = await response.json();
      if (data && Array.isArray(data.suggestions)) {
        setSuggestions(data.suggestions);
      } else {
        throw new Error("Invalid structure returned by Gemini analytics.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred during intelligence synthesis.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeploy = (item: SuggestionItem, index: number) => {
    onDeployTask(item.title, item.description, item.category, item.difficulty);
    setDeployedIndexes((prev) => [...prev, index]);
  };

  const getCategoryColor = (cat: TaskCategory) => {
    const map: Record<TaskCategory, string> = {
      work: "border-amber-500/30 text-amber-400 bg-amber-500/5",
      fitness: "border-orange-500/30 text-orange-400 bg-orange-500/5",
      health: "border-emerald-500/30 text-emerald-400 bg-emerald-500/5",
      learning: "border-indigo-500/30 text-indigo-400 bg-indigo-500/5",
      finance: "border-rose-500/30 text-rose-400 bg-rose-500/5",
      other: "border-zinc-700 text-zinc-400 bg-zinc-800/10"
    };
    return map[cat] || "border-zinc-700 text-zinc-400";
  };

  const getDifficultyColor = (diff: TaskDifficulty) => {
    const map: Record<TaskDifficulty, string> = {
      easy: "text-emerald-400",
      medium: "text-amber-400",
      hard: "text-orange-400",
      epic: "text-rose-500 animate-pulse text-shadow-sm"
    };
    return map[diff] || "text-zinc-400";
  };

  return (
    <div className="bg-[#050505] border border-zinc-900 rounded-xl overflow-hidden relative shadow-[0_4px_30px_rgba(0,0,0,0.8)]">
      {/* Visual background gradient mesh subtle accents */}
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-transparent to-cyan-500/5 pointer-events-none" />

      {/* Title info bar */}
      <div className="p-5 border-b border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1 px-1.5 rounded bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]">
              <Sparkles size={13} className="animate-spin duration-3000" />
            </div>
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">Gemini Strategic Calibration Suggestions</h3>
          </div>
          <p className="text-[10px] text-zinc-500 leading-normal font-sans">
            Queries your personal goals profile and deep history timeline directly to craft optimal daily tasks.
          </p>
        </div>

        <button
          onClick={fetchAISuggestions}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-mono font-bold text-[10.5px] uppercase tracking-wider rounded transition-all duration-200 shadow-[0_2px_15px_rgba(79,70,229,0.35)] disabled:opacity-50 cursor-pointer focus:outline-none flex-none h-fit self-end sm:self-center"
        >
          {loading ? (
            <>
              <Loader2 size={12} className="animate-spin text-white" />
              <span>Analyzing Vectors...</span>
            </>
          ) : (
            <>
              <Sparkles size={12} className="text-indigo-200" />
              <span>{suggestions.length > 0 ? "Re-Calibrate Advice" : "Evaluate Goals Advice"}</span>
            </>
          )}
        </button>
      </div>

      {/* Main Container */}
      <div className="p-5 relative z-10">
        {error && (
          <div className="p-3 bg-rose-950/15 border border-rose-900/30 text-rose-400 font-mono text-[10px] rounded text-center">
            {error}
          </div>
        )}

        {suggestions.length === 0 && !loading && !error && (
          <div className="py-7 text-center space-y-4 max-w-lg mx-auto">
            <div className="flex items-center justify-center gap-1.5 text-zinc-650 flex-wrap">
              <Target size={14} className="text-zinc-550" />
              <span className="font-mono text-[9px] uppercase tracking-widest font-bold">Goals Telemetry Link Check</span>
            </div>
            <div className="bg-[#030303] border border-zinc-950 p-4 rounded-lg space-y-2.5">
              <div className="text-[10px] text-zinc-400 space-y-1">
                <p className="font-medium">Active Profile Goals Calibrated:</p>
                <p className="text-[9px] text-[#00ffcc] font-mono whitespace-pre-wrap leading-relaxed truncate max-w-md mx-auto italic">
                  "{userGoals || "No specific goal sets recorded. Silently calibrating defaults..."}"
                </p>
              </div>
              <p className="text-[10px] text-zinc-500 leading-normal font-sans">
                To receive highly aligned tasks, optimize your calibration text inside your Profile Setup dashboard, then trigger Gemini optimization above.
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <Loader2 size={24} className="text-indigo-400 animate-spin" />
            <div className="text-center font-mono space-y-1">
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold animate-pulse">Running Neural Calibration Matrix</p>
              <p className="text-[9px] text-zinc-550 italic">"Aligning metrics to optimize focus output vectors..."</p>
            </div>
          </div>
        )}

        {suggestions.length > 0 && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {suggestions.map((item, idx) => {
              const isDeployed = deployedIndexes.includes(idx);
              return (
                <div
                  key={idx}
                  className={`flex flex-col justify-between border rounded-xl p-4 transition-all duration-300 relative ${
                    isDeployed 
                      ? "bg-emerald-950/5 border-emerald-900/35 opacity-75"
                      : "bg-[#070709] border-zinc-900 hover:border-indigo-900/50 hover:bg-[#09090d]"
                  }`}
                >
                  {/* Category Card Header */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 border rounded text-[8px] font-mono uppercase tracking-widest font-bold ${getCategoryColor(item.category)}`}>
                        {item.category}
                      </span>
                      <span className="text-[8.5px] font-mono text-zinc-500 flex items-center gap-1">
                        Difficulty: <span className={getDifficultyColor(item.difficulty)}>{item.difficulty}</span>
                      </span>
                    </div>

                    <h4 className="text-[11px] font-mono font-bold text-white uppercase tracking-tight mt-1 line-clamp-1">
                      {item.title}
                    </h4>

                    <p className="text-[10px] text-zinc-400 font-sans leading-normal line-clamp-3">
                      {item.description}
                    </p>
                  </div>

                  {/* Suggestion rationale coach box */}
                  <div className="mt-4 pt-3 border-t border-zinc-900/60 space-y-3">
                    <div className="bg-black/40 border border-zinc-950 p-2 rounded text-[9.5px] text-indigo-300/90 leading-relaxed font-sans italic flex gap-1 items-start">
                      <span className="text-xs leading-none text-indigo-400 pt-0.5 font-bold font-mono flex-none">&ldquo;</span>
                      <span>{item.rationale}</span>
                      <span className="text-xs leading-none text-indigo-400 self-end font-bold font-mono flex-none">&rdquo;</span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500">
                      <span>Commit: <span className="text-zinc-300 font-bold">{item.estimatedMinutes}M</span></span>
                      <span>Reward: <span className="text-emerald-400 font-bold">+{item.expAward} EXP</span></span>
                    </div>

                    <button
                      onClick={() => !isDeployed && handleDeploy(item, idx)}
                      disabled={isDeployed}
                      className={`w-full py-1.5 rounded font-mono font-bold text-[9px] uppercase tracking-wider flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer ${
                        isDeployed
                          ? "bg-emerald-950/20 border border-emerald-500/20 text-emerald-400"
                          : "bg-zinc-900 hover:bg-indigo-950/30 border border-zinc-800 hover:border-indigo-500/40 text-zinc-300 hover:text-indigo-300"
                      }`}
                    >
                      {isDeployed ? (
                        <>
                          <Check size={10} className="text-emerald-400" />
                          <span>Active Protocol</span>
                        </>
                      ) : (
                        <>
                          <span>Load Framework</span>
                          <ArrowRight size={10} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
