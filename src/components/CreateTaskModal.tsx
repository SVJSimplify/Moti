import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Plus, Sparkles, BookOpen, Weight, DollarSign, Briefcase, Heart, Cpu } from "lucide-react";
import { TaskCategory, TaskDifficulty } from "../types";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (title: string, description: string, category: TaskCategory, difficulty: TaskDifficulty) => void;
}

export default function CreateTaskModal({ isOpen, onClose, onCreate }: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TaskCategory>("work");
  const [difficulty, setDifficulty] = useState<TaskDifficulty>("medium");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title, description, category, difficulty);
    
    // reset form
    setTitle("");
    setDescription("");
    setCategory("work");
    setDifficulty("medium");
    onClose();
  };

  const categories: { value: TaskCategory; label: string; icon: any }[] = [
    { value: "work", label: "Work", icon: Briefcase },
    { value: "fitness", label: "Fitness", icon: Weight },
    { value: "learning", label: "Learning", icon: BookOpen },
    { value: "health", label: "Health", icon: Heart },
    { value: "finance", label: "Finance", icon: DollarSign },
    { value: "other", label: "General", icon: Cpu }
  ];

  const difficulties: { value: TaskDifficulty; label: string; exp: string }[] = [
    { value: "easy", label: "EASY", exp: "120 EXP" },
    { value: "medium", label: "MEDIUM", exp: "300 EXP" },
    { value: "hard", label: "HARD", exp: "650 EXP" },
    { value: "epic", label: "EPIC", exp: "1200 EXP" }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop screen filter */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#060608]/80 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-lg overflow-hidden rounded-xl border border-neutral-800 bg-[#0c0d10] p-6 shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-900 pb-3 mb-5">
              <div className="flex items-center gap-2">
                <Plus size={16} className="text-cyan-400" />
                <h2 className="text-sm font-display font-bold text-white tracking-widest uppercase">CONSTRUCT FOCUS BLUEPRINT</h2>
              </div>
              <button
                id="close_modal_btn"
                onClick={onClose}
                className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-neutral-900 transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider">BLUEPRINT TITLE</label>
                <input
                   id="task_title_input"
                   type="text"
                   required
                   value={title}
                   onChange={(e) => setTitle(e.target.value)}
                   placeholder="e.g. Implement Core Authentication Logic"
                   autoComplete="off"
                   className="w-full bg-[#070709] border border-neutral-800 focus:border-cyan-500 rounded-md p-2.5 text-xs text-white placeholder-neutral-700 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider">INTENDED CONSTRAINTS & OUTPUT GOALS</label>
                <textarea
                  id="task_desc_input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your expected progress or specific targets so the verification intelligence can audit accurately."
                  rows={3}
                  className="w-full bg-[#070709] border border-neutral-800 focus:border-cyan-500 rounded-md p-2.5 text-xs text-white placeholder-neutral-700 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition-all resize-none"
                />
              </div>

              {/* Category selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider">CLASSIFICATION CATEGORY</label>
                <div className="grid grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const IconComp = cat.icon;
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setCategory(cat.value)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-md border text-left transition-all duration-200 ${
                          category === cat.value
                            ? "border-cyan-500/50 bg-cyan-950/10 text-cyan-400"
                            : "border-neutral-900 bg-neutral-950/40 text-neutral-400 hover:text-white"
                        }`}
                      >
                        <IconComp size={12} className="flex-none" />
                        <span className="text-[10px] font-mono uppercase tracking-wider truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Difficulty Levels */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider">GRAVITY DIFFICULTY (REWARD INDEX)</label>
                <div className="grid grid-cols-4 gap-2">
                  {difficulties.map((diff) => (
                    <button
                      key={diff.value}
                      type="button"
                      onClick={() => setDifficulty(diff.value)}
                      className={`p-2.5 rounded-md border text-center flex flex-col items-center justify-center transition-all duration-200 ${
                        difficulty === diff.value
                          ? diff.value === "easy" 
                            ? "border-neutral-500 bg-neutral-900 text-white"
                            : diff.value === "medium"
                            ? "border-cyan-500 bg-cyan-950/20 text-cyan-400"
                            : diff.value === "hard"
                            ? "border-violet-500 bg-violet-950/20 text-violet-400"
                            : "border-red-500 bg-rose-950/20 text-rose-400 font-bold"
                          : "border-neutral-900 bg-neutral-950/40 text-neutral-500 hover:text-neutral-400"
                      }`}
                    >
                      <span className="text-[10px] font-mono font-bold tracking-wider">{diff.label}</span>
                      <span className="text-[9px] font-mono opacity-80 mt-0.5">{diff.exp}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit button */}
              <button
                id="submit_task_btn"
                type="submit"
                className="w-full mt-4 py-2.5 rounded-[#040405] bg-cyan-500 text-black font-mono font-bold text-xs uppercase tracking-widest hover:bg-cyan-400 transition-all duration-200 shadow-md shadow-cyan-950/30"
              >
                INITIALIZE TASK BLUEPRINT
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
