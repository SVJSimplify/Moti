import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Pause, Square, ShieldAlert, CheckCircle2, AlertTriangle, Sparkles } from "lucide-react";
import { Task, FocusSession } from "../types";

interface FocusMonitorProps {
  task: Task;
  onPauseToggle: () => void;
  onStopSession: (durationMinutes: number, passedChecks: number, totalChecks: number) => void;
  onPresenceFailed: () => void;
  onCompleteWithProof: (proof: string) => void;
  isBypassMode: boolean;
}

export default function FocusMonitor({
  task,
  onPauseToggle,
  onStopSession,
  onPresenceFailed,
  onCompleteWithProof,
  isBypassMode
}: FocusMonitorProps) {
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isActive, setIsActive] = useState(true);
  
  // Presence Check states
  const [isAlertActive, setIsAlertActive] = useState(false);
  const [alertCountdown, setAlertCountdown] = useState(15);
  const [checksCount, setChecksCount] = useState({ passed: 0, required: 0 });
  
  // Tasks completion proof input
  const [showProofForm, setShowProofForm] = useState(false);
  const [proofText, setProofText] = useState("");
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const alertTimerRef = useRef<NodeJS.Timeout | null>(null);
  const nextCheckInSeconds = useRef<number>(0);

  // Set up random presence check timestamps on load
  useEffect(() => {
    // Determine a random time (between 20s and 60s for demo, normally every few minutes)
    // To make it fun and testable without waiting hours, we schedule check-ins every 45-80 seconds of focus
    nextCheckInSeconds.current = Math.floor(Math.random() * 35) + 30;
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (alertTimerRef.current) clearInterval(alertTimerRef.current);
    };
  }, []);

  // Primary active timer effect
  useEffect(() => {
    if (isActive && !isAlertActive && !showProofForm) {
      timerRef.current = setInterval(() => {
        setSecondsElapsed((prev) => {
          const current = prev + 1;
          
          // Check if we hit the next scheduled presence trigger
          if (current >= nextCheckInSeconds.current) {
            triggerPresenceAlert();
          }
          return current;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isAlertActive, showProofForm]);

  // Presence check alert countdown effect
  useEffect(() => {
    if (isAlertActive) {
      alertTimerRef.current = setInterval(() => {
        setAlertCountdown((prev) => {
          if (prev <= 1) {
            handlePresenceFailure();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (alertTimerRef.current) {
        clearInterval(alertTimerRef.current);
        alertTimerRef.current = null;
      }
    }

    return () => {
      if (alertTimerRef.current) clearInterval(alertTimerRef.current);
    };
  }, [isAlertActive]);

  const triggerPresenceAlert = () => {
    // Pause main timer progression silently while alert is running
    setIsAlertActive(true);
    setAlertCountdown(15);
    setChecksCount((prev) => ({ ...prev, required: prev.required + 1 }));
    
    // Play subtle high-frequency system sound if browser permits
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      // Ignored if browser block audio without gesture
    }
  };

  const handlePresenceSuccess = () => {
    setIsAlertActive(false);
    setChecksCount((prev) => ({ ...prev, passed: prev.passed + 1 }));
    
    // Play nice success tone
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(1320, audioCtx.currentTime); // E6 note
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    } catch (e) {}

    // Reschedule next presence check after 45 to 90 seconds from now
    nextCheckInSeconds.current = secondsElapsed + Math.floor(Math.random() * 45) + 40;
  };

  const handlePresenceFailure = () => {
    setIsAlertActive(false);
    setIsActive(false);
    onPresenceFailed(); // Notify parent of failure/pause penalty
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const roundedMinutes = Math.max(1, Math.round(secondsElapsed / 60));

  const handleCompleteClick = () => {
    setIsActive(false);
    setShowProofForm(true);
  };

  const submitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofText.trim()) return;
    
    setIsSubmittingProof(true);
    try {
      await onCompleteWithProof(proofText);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  return (
    <div id="focus_monitor" className="relative overflow-hidden rounded-xl border border-neutral-800 bg-[#0c0d10] p-6 glow-cyan">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-neutral-900 pb-4 mb-6">
        <div>
          <div className="font-mono text-xs text-cyan-400 tracking-widest uppercase">ACTIVE EXECUTING CHAMBER</div>
          <h2 className="text-xl font-display font-semibold text-white tracking-tight">{task.title}</h2>
          <p className="text-xs text-neutral-500 font-sans mt-0.5 max-w-xl">{task.description || "No specific goal constraints configured."}</p>
        </div>
        <div className="mt-4 md:mt-0 flex gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-md border border-neutral-800 bg-[#111317]">
            <span className="text-neutral-500 mr-2 uppercase font-mono">Difficulty:</span>
            <span className="text-white font-semibold uppercase font-mono">{task.difficulty}</span>
          </div>
          <div className="px-3 py-1.5 rounded-md border border-neutral-800 bg-[#111317]">
            <span className="text-neutral-500 mr-2 uppercase font-mono">Checks passed:</span>
            <span className="text-cyan-400 font-semibold font-mono">{checksCount.passed}/{checksCount.required}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4">
        {/* Circle Clock Progression */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* Ambient Pulse Ring */}
            <motion.div 
              animate={{ 
                scale: isActive ? [1, 1.05, 1] : 1,
                opacity: isActive ? [0.1, 0.25, 0.1] : 0.1
              }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-cyan-500"
            />
            {/* Inner Ring Frame */}
            <div className="absolute inset-2 rounded-full bg-[#0a0b0d] border border-neutral-800 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-light tracking-widest text-[#f3f4f6]">
                {formatTime(secondsElapsed)}
              </span>
              <span className="font-mono text-[9px] text-cyan-500/80 tracking-widest uppercase mt-1">
                {isActive ? "MONITORING ACTION" : "SESSION PAUSED"}
              </span>
            </div>
            
            {/* Orbiting Radar Dot */}
            {isActive && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                className="absolute inset-0 pointer-events-none"
              >
                <div className="absolute -top-1 left-[calc(50%-4px)] w-2 h-2 rounded-full bg-cyan-400 glow-cyan" />
              </motion.div>
            )}
          </div>
        </div>

        {/* Action controls & prompt verification */}
        <div className="lg:col-span-8 space-y-4">
          <div className="text-sm leading-relaxed text-neutral-400">
            Keep this window visible. The platform checks your activity dynamically.
            At random periods, a presence check will sound. You must acknowledge it immediately to preserve your chain multiplier.
          </div>

          <div className="bg-[#111318]/50 border border-neutral-900 rounded-lg p-3 text-xs text-neutral-500 flex items-center gap-2.5">
            <ShieldAlert size={14} className="text-neutral-400 flex-none" />
            <span>Unacknowledged presence checks will immediately suspend your focus, freeze timer, and decay rank score.</span>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              id="pause_session_btn"
              onClick={() => {
                setIsActive(!isActive);
                onPauseToggle();
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-md font-mono text-xs border tracking-wider transition-all duration-300 ${
                isActive 
                  ? "border-neutral-800 hover:border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-300"
                  : "border-cyan-500/30 hover:border-cyan-500 bg-cyan-950/20 hover:bg-cyan-900/30 text-cyan-400"
              }`}
            >
              {isActive ? <Pause size={14} /> : <Play size={14} />}
              {isActive ? "SUSPEND SYSTEM" : "RESUME SYSTEM"}
            </button>

            <button
              id="cancel_session_btn"
              onClick={() => onStopSession(roundedMinutes, checksCount.passed, checksCount.required)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-md font-mono text-xs border border-neutral-800 hover:border-red-950 bg-neutral-950 hover:bg-red-950/20 text-neutral-400 hover:text-red-400 transition-all duration-300"
            >
              <Square size={14} />
              FORCE QUIT
            </button>

            <button
              id="verify_completion_trigger"
              onClick={handleCompleteClick}
              className="flex items-center gap-2 px-5 py-2.5 rounded-md font-mono text-xs font-medium bg-emerald-500 text-black hover:bg-emerald-400 selection:bg-emerald-600 transition-all duration-300"
            >
              <CheckCircle2 size={14} />
              SUBMIT EVIDENCE FOR VERIFICATION
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Presence Alert Overlay */}
      <AnimatePresence>
        {isAlertActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md flex items-center justify-center p-6 z-40"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="max-w-md w-full bg-[#111317] border border-rose-500/40 rounded-xl p-6 text-center space-y-6 glow-rose"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500">
                <AlertTriangle size={24} className="animate-pulse" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-display font-semibold text-rose-400 uppercase tracking-wider">PRESENCE CHECK TRIGGERED</h3>
                <p className="text-sm text-neutral-400">
                  The accountability engine needs physical verification that you are actively executing your task. Confirm your presence now.
                </p>
              </div>

              <div className="py-2">
                <div className="font-mono text-5xl font-semibold text-white tracking-widest">
                  00:{alertCountdown.toString().padStart(2, "0")}
                </div>
                <div className="text-[9px] font-mono text-neutral-500 uppercase tracking-widest mt-1">SECONDS TO SHUTDOWN PENALTY</div>
              </div>

              <button
                id="presence_acknowledge_btn"
                onClick={handlePresenceSuccess}
                className="w-full py-3 px-4 rounded-md font-mono text-xs font-semibold bg-rose-600 text-white hover:bg-rose-500 tracking-widest uppercase transition-all duration-300 shadow-lg shadow-rose-950/35"
              >
                I AM HERE // CONFIRM ACTIVITY
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Completion Log Evidence Form Overlay */}
      <AnimatePresence>
        {showProofForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#08090b]/95 backdrop-blur-md flex items-center justify-center p-6 z-40"
          >
            <motion.div
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="max-w-lg w-full bg-[#111317] border border-neutral-800 rounded-xl p-6 space-y-5"
            >
              <div className="flex items-center gap-2 border-b border-neutral-900 pb-3">
                <Sparkles size={16} className="text-emerald-400" />
                <h3 className="text-sm font-display font-bold text-white uppercase tracking-widest">AI EVIDENCE SUBMISSION</h3>
              </div>

              <p className="text-xs text-neutral-400 leading-relaxed">
                Describe precisely what actions you executed, your insights, lessons learned, or details of your outputs during this focus session.
                <span className="text-cyan-400 font-semibold block mt-1">
                  The artificial checking intelligence evaluates the specific truthfulness and caliber of your log before awarding EXP and Rank Points.
                </span>
                {isBypassMode && (
                  <span className="text-amber-500 font-medium block mt-1">
                    System is currently running in local verification bypass mode. Sincere reports are still audited by the local heuristic evaluator.
                  </span>
                )}
              </p>

              <form onSubmit={submitProof} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-mono text-neutral-500 uppercase tracking-wider">COMPLETION REPORT LOG</label>
                  <textarea
                    id="evidence_input_textarea"
                    required
                    value={proofText}
                    onChange={(e) => setProofText(e.target.value)}
                    placeholder="e.g. Completed refactoring of index file and extracted modular TaskCard and FocusMonitor components. Managed to fix the HMR dependency imports and resolved type warnings. Main challenges were the custom timers state update loops."
                    rows={4}
                    className="w-full bg-[#0a0a0c] border border-neutral-800 focus:border-cyan-500 rounded-md p-3 text-xs text-neutral-300 font-sans focus:outline-none focus:ring-1 focus:ring-cyan-500 placeholder-neutral-700 resize-none transition-all duration-200"
                  />
                  <div className="text-[10px] text-neutral-500 font-mono text-right">
                    {proofText.length} characters (higher detail = higher quality verification index)
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProofForm(false);
                      setIsActive(true);
                    }}
                    className="flex-1 py-2.5 rounded-md font-mono text-xs border border-neutral-800 hover:bg-neutral-800 text-neutral-400 transition-all duration-300"
                  >
                    RETURN TO FOCUS
                  </button>

                  <button
                    id="submit_evidence_api_btn"
                    type="submit"
                    disabled={isSubmittingProof || !proofText.trim()}
                    className="flex-1 py-2.5 rounded-[#040405] bg-emerald-500 text-black font-mono text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    {isSubmittingProof ? (
                      <>
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                        AUDITING EVIDENCE...
                      </>
                    ) : (
                      "SUBMIT & RECOLLECT EXP"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
