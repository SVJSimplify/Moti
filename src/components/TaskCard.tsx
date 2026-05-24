import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Play, 
  Trash2, 
  Sparkles, 
  CheckCircle, 
  XCircle, 
  Clock, 
  RefreshCw, 
  Tag, 
  Sliders,
  AlertTriangle,
  Scale,
  ShieldAlert,
  BadgeCheck
} from "lucide-react";
import { Task, TaskDifficulty, TaskCategory } from "../types";
import { calculateBlueprintIntegrity } from "../lib/integrity";

interface TaskCardProps {
  key?: string;
  task: Task;
  onStartFocus: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onRestart: (taskId: string) => void;
  onDispute?: (taskId: string, feedback: string) => void;
}

function DisputeWidget({ taskId, onDispute }: { taskId: string; onDispute: (taskId: string, feedback: string) => void }) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [disputeText, setDisputeText] = useState("");

  if (!isFormOpen) {
    return (
      <button
        type="button"
        id={`file_dispute_btn_${taskId}`}
        onClick={() => setIsFormOpen(true)}
        className="w-full text-center py-2 rounded bg-zinc-900 hover:bg-rose-950/20 border border-zinc-800 hover:border-rose-900/30 text-rose-400 hover:text-rose-300 font-mono text-[9px] font-semibold tracking-wider mt-2.5 transition-all duration-300"
      >
        ⚠️ AI VERDICT REJECTED? FILE DIRECT TESTIMONY OVERRIDE
      </button>
    );
  }

  return (
    <div className="space-y-2 mt-2 pt-2.5 border-t border-rose-900/20">
      <p className="text-[9px] text-zinc-500 font-mono leading-tight uppercase">Provide physical evidence/reflection to overrule audit failure:</p>
      <textarea
        required
        value={disputeText}
        onChange={(e) => setDisputeText(e.target.value)}
        placeholder="Explain why this represents actual human work (e.g. 'I wrote the components manually and summarized my own logic struggle...')"
        rows={2}
        className="w-full bg-[#050505] border border-zinc-800 focus:border-cyan-500/50 rounded p-2 text-[10px] text-white focus:outline-none placeholder-zinc-700 resize-none transition"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setIsFormOpen(false)}
          className="flex-1 py-1.5 text-center bg-zinc-950 border border-zinc-900 text-zinc-500 hover:text-zinc-300 font-mono text-[9px] rounded uppercase transition"
        >
          CANCEL
        </button>
        <button
          type="button"
          disabled={!disputeText.trim()}
          onClick={() => {
            onDispute(taskId, disputeText);
            setIsFormOpen(false);
          }}
          className="flex-grow py-1.5 text-center bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-semibold text-[9px] rounded uppercase transition disabled:opacity-45"
        >
          ACCEPT TESTIMONY // RESTORE RP + EXP
        </button>
      </div>
    </div>
  );
}

export default function TaskCard({ task, onStartFocus, onDelete, onRestart, onDispute }: TaskCardProps) {
  const integrity = calculateBlueprintIntegrity(task.title, task.description || "");

  // Color configuration helpers based on difficulty
  const getDifficultyStyles = (difficulty: TaskDifficulty) => {
    switch (difficulty) {
      case "easy":
        return "border-neutral-800 text-neutral-400 bg-neutral-900/30";
      case "medium":
        return "border-cyan-500/20 text-cyan-400 bg-cyan-950/5";
      case "hard":
        return "border-violet-500/20 text-violet-400 bg-violet-950/5";
      case "epic":
        return "border-red-500/30 text-rose-400 bg-rose-950/10 shadow-sm shadow-rose-950/10";
    }
  };

  const difficultyExp = {
    easy: 120,
    medium: 300,
    hard: 650,
    epic: 1200
  };

  const getCategoryColor = (category: TaskCategory) => {
    switch (category) {
      case "work": return "text-[#60a5fa]";
      case "fitness": return "text-[#34d399]";
      case "health": return "text-[#f87171]";
      case "learning": return "text-[#fbbf24]";
      case "finance": return "text-[#a78bfa]";
      default: return "text-neutral-400";
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
      id={`task-card-${task.id}`}
      className={`rounded-lg border bg-[#0b0c0f] p-5 flex flex-col justify-between transition-all duration-300 relative overflow-hidden group ${
        task.status === "doing"
          ? "border-cyan-500/50 shadow-md shadow-cyan-950/10 bg-[#0d1014]"
          : task.status === "completed"
          ? "border-emerald-500/20 bg-emerald-950/2"
          : task.status === "failed"
          ? "border-rose-950/30 bg-rose-950/2"
          : "border-neutral-900 hover:border-neutral-805"
      }`}
    >
      {/* Decorative vertical category notch */}
      <div 
        className={`absolute left-0 top-0 bottom-0 w-[3px] transition-all duration-300 ${
          task.status === "completed"
            ? "bg-emerald-500/40"
            : task.status === "doing"
            ? "bg-cyan-500"
            : task.status === "failed"
            ? "bg-rose-500/40"
            : "bg-neutral-800 group-hover:bg-neutral-700"
        }`}
      />

      <div className="space-y-3.5 pl-1.5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className={`text-sm font-display font-semibold leading-relaxed ${
              task.status === "completed" ? "text-neutral-500 line-through" : "text-[#f3f4f6]"
            }`}>
              {task.title}
            </h3>
            
            {/* Metadata Badges */}
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <span className={`capitalize font-semibold px-2 py-0.5 rounded border ${getDifficultyStyles(task.difficulty)}`}>
                {task.difficulty}
              </span>
              <span className="flex items-center gap-1 text-neutral-500">
                <Tag size={10} className="text-neutral-600" />
                <span className={getCategoryColor(task.category)}>{task.category}</span>
              </span>
              <span className="text-neutral-600">//</span>
              <span className="text-neutral-500">{difficultyExp[task.difficulty]} EXP</span>
              <span className="text-neutral-600">//</span>
              <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold tracking-tight ${
                integrity.level === "WEAK" 
                  ? "border-rose-900/40 bg-rose-950/20 text-rose-400" 
                  : integrity.level === "MEDIUM"
                  ? "border-amber-900/30 bg-amber-950/10 text-amber-500"
                  : integrity.level === "STRONG"
                  ? "border-cyan-900/30 bg-cyan-950/10 text-cyan-400"
                  : "border-emerald-900/30 bg-emerald-950/10 text-emerald-400"
              }`} title={integrity.feedback}>
                {integrity.level === "WEAK" ? <ShieldAlert size={10} /> : <BadgeCheck size={10} />}
                {integrity.level} ({integrity.score}%)
              </span>
            </div>
          </div>

          <button
            id={`delete_task_${task.id}`}
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded-md hover:bg-neutral-900 text-neutral-600 hover:text-red-400/80 transition-all duration-200"
            title="Delete task blueprint"
          >
            <Trash2 size={13} />
          </button>
        </div>

        <p className={`text-xs leading-relaxed ${
          task.status === "completed" ? "text-neutral-600" : "text-neutral-400"
        }`}>
          {task.description || "No criteria provided."}
        </p>

        {/* Verification Status Feedback Section */}
        {task.status === "completed" && task.verificationLog && (
          <div className="mt-3 p-3 bg-neutral-950/70 border border-neutral-900 rounded-md space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono border-b border-neutral-900 pb-1.5">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Sparkles size={11} />
                {task.verificationLog.isDisputed ? "OPERATOR OVERRIDE METRICS" : "VERIFICATION METRICS"}
              </span>
              <span className="text-neutral-500">
                Rating: <strong className="text-neutral-300 font-semibold">{task.verificationLog.rating}/100</strong>
              </span>
            </div>
            
            <p className="text-[11px] text-neutral-450 italic font-mono leading-relaxed">
              "{task.verificationLog.feedback}"
            </p>

            {task.verificationLog.isDisputed && (
              <div className="text-[10px] bg-emerald-950/30 p-2.5 border border-emerald-900/30 text-emerald-400/90 rounded font-mono leading-relaxed space-y-1">
                <div className="font-semibold text-emerald-300 uppercase tracking-wider text-[9px] flex items-center gap-1">
                  <Scale size={10} /> HUMAN TESTIMONY CLEARANCE
                </div>
                <div>"{task.verificationLog.userDisputeFeedback}"</div>
              </div>
            )}

            <div className="flex items-center justify-between text-[9px] font-mono pt-1 text-neutral-500 border-t border-neutral-900/50 mt-1">
              <span>MULTIPLIER: <strong className="text-cyan-400">{task.verificationLog.isDisputed ? "1.0" : task.verificationLog.expMultiplier}x</strong></span>
              <span>VERIFIED REAL</span>
            </div>
          </div>
        )}

        {task.status === "failed" && (
          <div className="space-y-3">
            {task.verificationLog ? (
              <div className="mt-3 p-3 bg-rose-950/20 border border-rose-900/30 rounded-md space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono border-b border-rose-900/20 pb-1.5">
                  <span className="flex items-center gap-1 text-rose-400 tracking-wider font-semibold">
                    <AlertTriangle size={12} /> VERIFICATION REJECTED
                  </span>
                  <span className="text-neutral-500">
                    Confidence: <strong className="text-rose-400 font-semibold">{task.verificationLog.aiDetectionScore}%</strong>
                  </span>
                </div>

                {task.verificationLog.detectedAIGeneratorActive && (
                  <div className="text-[10px] bg-red-950/50 border border-red-900/40 rounded p-2.5 space-y-1 text-zinc-400 font-mono">
                    <span className="font-bold block text-red-300 uppercase text-[9px] tracking-wider">🤖 AI GENERATION / HUMANIZATION DETECTED</span>
                    <span className="block leading-relaxed"><strong>Indicators:</strong> {task.verificationLog.aiReasoning}</span>
                  </div>
                )}

                <p className="text-[11px] text-zinc-400 leading-normal italic font-mono">
                  "{task.verificationLog.feedback}"
                </p>

                {onDispute && (
                  <DisputeWidget taskId={task.id} onDispute={onDispute} />
                )}
              </div>
            ) : (
              <div className="mt-2 p-3 bg-rose-950/5 border border-rose-950/20 rounded text-[11px] text-rose-450 font-mono">
                Focus session was abandoned or check-in validation was suspended. Accountability decay was recorded.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 pt-3.5 border-t border-neutral-950 pl-1.5 flex items-center justify-between">
        <span className="text-[10px] text-neutral-500 font-mono tracking-wider flex items-center gap-1">
          <Clock size={11} className="text-neutral-600" />
          {task.status === "completed" 
            ? "COMMITTED" 
            : task.status === "doing" 
            ? "PROCESSING..." 
            : task.status === "verifying" 
            ? "AUDITING CORE..." 
            : "READY"}
        </span>

        <div className="flex gap-2">
          {task.status === "unstarted" && (
            <button
              id={`start_task_${task.id}`}
              onClick={() => onStartFocus(task.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-neutral-900 hover:bg-[#121419] border border-neutral-800 hover:border-cyan-500/40 text-neutral-300 hover:text-cyan-400 font-mono text-[10px] tracking-wider transition-all duration-300"
            >
              <Play size={10} />
              ENGAGE CHAMBER
            </button>
          )}

          {task.status === "doing" && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-950/20 text-cyan-400 font-mono text-[10px] font-medium animate-pulse border border-cyan-800/30">
              ACTIVE FOCUSING
            </span>
          )}

          {task.status === "verifying" && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-950/20 text-amber-500 font-mono text-[10px] font-medium border border-amber-800/20">
              <RefreshCw size={10} className="animate-spin" />
              VERIFYING
            </span>
          )}

          {(task.status === "completed" || task.status === "failed") && (
            <button
              id={`restart_task_${task.id}`}
              onClick={() => onRestart(task.id)}
              className="flex items-center gap-1 px-2 py-1 rounded bg-neutral-950 hover:bg-neutral-900 border border-neutral-900 text-neutral-500 hover:text-neutral-300 font-mono text-[9px] transition-all duration-300"
              title="Reset task to restart focus sessions"
            >
              RE-RUN BLUEPRINT
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
