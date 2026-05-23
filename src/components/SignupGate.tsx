import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldAlert, 
  Terminal, 
  User, 
  Calendar, 
  Target, 
  RefreshCw, 
  Fingerprint,
  Lock,
  ArrowRight
} from "lucide-react";
import { UserSession } from "../types";

interface SignupGateProps {
  onCompleteSignup: (session: UserSession) => void;
}

export default function SignupGate({ onCompleteSignup }: SignupGateProps) {
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | "">("");
  const [goals, setGoals] = useState("");
  
  // Security captcha state
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  
  // Cognitive math security check
  const [mathNum1, setMathNum1] = useState(0);
  const [mathNum2, setMathNum2] = useState(0);
  const [mathInput, setMathInput] = useState("");
  
  // Confirm humanness checkbox
  const [affirmChecked, setAffirmChecked] = useState(false);
  
  // Anti-Bot Timing tracking
  const mountTimeRef = useRef<number>(0);
  
  // Feedback alerts
  const [securityMessage, setSecurityMessage] = useState<{ text: string; type: "error" | "info" } | null>(null);

  // Initialize secure challenge calibration parameters on load
  const generateChallenges = () => {
    // 1. Generate alphanumeric seal
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // clear of confusing chars like 0, O, 1, I
    let token = "";
    for (let i = 0; i < 5; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaCode(`V-` + token);

    // 2. Generate double cognitive sum check
    setMathNum1(Math.floor(Math.random() * 9) + 4);
    setMathNum2(Math.floor(Math.random() * 8) + 3);
    
    // Clear inputs
    setCaptchaInput("");
    setMathInput("");
  };

  useEffect(() => {
    mountTimeRef.current = Date.now();
    generateChallenges();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage(null);

    // Baseline validations
    if (!name.trim()) {
      setSecurityMessage({ text: "Name field required.", type: "error" });
      return;
    }
    if (!age || age < 12 || age > 110) {
      setSecurityMessage({ text: "Please enter a valid age (12-110). Input is required.", type: "error" });
      return;
    }
    if (!goals.trim() || goals.trim().length < 15) {
      setSecurityMessage({ text: "Inquiry Goals description is too brief (Minimum 15 characters required).", type: "error" });
      return;
    }

    // 1. Anti-Bot Timing Check (Cognitive delay threshold). Humans take time to fill detail.
    const timeSpentMs = Date.now() - mountTimeRef.current;
    if (timeSpentMs < 3000) {
      setSecurityMessage({
        text: "⚡ HACK ATTACK TRIGGERED: Verification submitted in under 3.0s. Rapid bot submission algorithm blocked.",
        type: "info"
      });
      generateChallenges();
      return;
    }

    // 2. Captcha verification check
    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setSecurityMessage({
        text: "❌ SECURITY SEAL MISMATCH: Dynamic Access Seal Mismatch. Verification failed.",
        type: "error"
      });
      generateChallenges();
      return;
    }

    // 3. Math puzzle cognitive confirmation
    const calculatedSum = mathNum1 + mathNum2;
    if (parseInt(mathInput, 10) !== calculatedSum) {
      setSecurityMessage({
        text: "❌ COGNITIVE AUDIT FAIL: Cognitive puzzle sum check failed. Real humanness unverified.",
        type: "error"
      });
      generateChallenges();
      return;
    }

    // 4. Manual checkpoint checkbox
    if (!affirmChecked) {
      setSecurityMessage({
        text: "❌ AGREEMENT GAGE: Please confirm the Human Accountability Affirmation box.",
        type: "error"
      });
      return;
    }

    // All clear - prepare authenticated profile
    const uniqueSessionToken = `SEC-CAL-${Math.floor(Math.random() * 89999 + 10000)}-${Math.random().toString(36).substring(3, 8).toUpperCase()}`;
    const userSessionData: UserSession = {
      name: name.trim(),
      age: Number(age),
      goals: goals.trim(),
      signupTime: new Date().toISOString(),
      secureToken: uniqueSessionToken
    };

    onCompleteSignup(userSessionData);
  };

  return (
    <div className="min-h-screen bg-[#040406] text-[#e3e4e6] flex items-center justify-center p-4 md:p-8 relative overflow-hidden font-sans select-none antialiased">
      {/* Visual cybernetic accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-cyan-950/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-rose-950/5 blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-[#0b0c0f] border border-zinc-90 w bg-gradient-to-b from-[#0e0f14] to-[#08090c] p-6 md:p-8 rounded-xl shadow-2xl relative"
      >
        {/* Terminal Header Decoration */}
        <div className="flex items-center justify-between border-b border-zinc-805 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Lock className="text-cyan-500 w-4 h-4" />
            <span className="text-[10px] font-mono tracking-[0.2em] font-medium text-cyan-400">SECURE LINK GATEWAY</span>
          </div>
          <span className="text-[9px] font-mono text-zinc-600">// COGNITIVE PROTOCOL</span>
        </div>

        <div className="space-y-2 mb-6">
          <h2 className="text-xl md:text-2xl font-light tracking-tight text-white uppercase font-display">
            OPERATOR CALIBRATION
          </h2>
          <p className="text-xs text-zinc-500 leading-relaxed max-w-sm">
            To prevent server exploitation and bot scripting, calibrate your identity profile into the Velocity accountability database.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* SECURE INPUTS PANEL */}
          <div className="space-y-4">
            
            {/* Operator Name */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                <User size={11} className="text-zinc-500" />
                Name/Intel Signature
              </label>
              <input
                required
                type="text"
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Marcus Aurelius"
                className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800"
              />
            </div>

            {/* Operator Age */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                <Calendar size={11} className="text-zinc-500" />
                Physical Age (Years)
              </label>
              <input
                required
                type="number"
                min="12"
                max="110"
                value={age}
                onChange={(e) => setAge(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="Years old"
                className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800"
              />
            </div>

            {/* Inquiry Goals */}
            <div className="space-y-1.5">
              <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                <Target size={11} className="text-zinc-500" />
                Target Performance Goals & Motivation
              </label>
              <textarea
                required
                rows={3}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="Verify what goals you aim to conquer and why physical accountability matters to your system today..."
                className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 resize-none leading-relaxed"
              />
            </div>

          </div>

          {/* PHYSICAL COGNITION BOT GUARD WALL */}
          <div className="bg-[#07080a] border border-zinc-805 rounded-lg p-4 space-y-4">
            
            <div className="flex items-center gap-1.5 border-b border-zinc-900 pb-2">
              <Fingerprint className="text-cyan-500 w-3.5 h-3.5" />
              <span className="text-[10px] font-mono font-semibold uppercase text-cyan-400 tracking-wider">Humanness Verification Seal</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Alphanumeric seal input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500">
                  <span>ACCESS CODE:</span>
                  <button 
                    type="button" 
                    onClick={generateChallenges}
                    className="hover:text-cyan-400 transition"
                    title="Refresh Challenge Keys"
                  >
                    <RefreshCw size={9} />
                  </button>
                </div>
                
                {/* Custom distorted dynamic token display container */}
                <div className="bg-zinc-950 border border-zinc-900 flex items-center justify-center py-2 px-3 rounded select-none font-mono text-cyan-500 font-bold tracking-[0.25em] text-xs skew-x-3 text-center shadow-inner select-none relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(18,22,30,0.1),rgba(0,0,0,0)_2px)] bg-[size:100%_4px] pointer-events-none opacity-40"></div>
                  {captchaCode}
                </div>

                <input
                  required
                  type="text"
                  autoComplete="off"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  placeholder="Verify seal code"
                  className="w-full bg-[#030303] border border-zinc-855 rounded py-1 px-2.5 font-mono text-[10px] text-center text-white placeholder-zinc-700 uppercase focus:outline-none focus:border-cyan-500/30 transition shadow-inner"
                />
              </div>

              {/* Cognitive micro computation math constraint */}
              <div className="space-y-1.5">
                <span className="text-[9px] font-mono text-zinc-500 block">HUMAN NUMERICAL AUDIT:</span>
                
                <div className="bg-zinc-950 border border-zinc-900 flex items-center justify-center py-2 px-3 rounded select-none font-mono text-zinc-400 font-semibold tracking-widest text-xs text-center shadow-inner relative overflow-hidden">
                  Value of {mathNum1} + {mathNum2} = ?
                </div>

                <input
                  required
                  type="number"
                  value={mathInput}
                  onChange={(e) => setMathInput(e.target.value)}
                  placeholder="Input arithmetic sum"
                  className="w-full bg-[#030303] border border-zinc-855 rounded py-1 px-2.5 font-mono text-[10px] text-center text-white placeholder-zinc-700 focus:outline-none focus:border-cyan-500/30 transition shadow-inner"
                />
              </div>
            </div>

            {/* Operator humanness confirm check */}
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={affirmChecked}
                onChange={() => setAffirmChecked(!affirmChecked)}
                className="mt-1 accent-cyan-500 flex-none bg-[#030303] rounded border-zinc-855"
              />
              <span className="text-[10px] font-mono text-zinc-500 leading-normal hover:text-zinc-400 transition select-none">
                I explicitly affirm that I am a physiological physical entity. I fully accept responsibility for fulfilling actions submitted to validation.
              </span>
            </label>

          </div>

          {/* Dynamic feedback messages */}
          <AnimatePresence mode="wait">
            {securityMessage && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`flex gap-2 p-3 border rounded text-[11px] font-mono leading-relaxed ${
                  securityMessage.type === "error" 
                    ? "bg-rose-950/20 border-rose-900/40 text-rose-400" 
                    : "bg-red-950/35 border-red-900/40 text-rose-300"
                }`}
              >
                <ShieldAlert size={14} className="flex-none mt-0.5" />
                <span>{securityMessage.text}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Complete Calibration Submit Button */}
          <button
            type="submit"
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold tracking-wider py-3 px-4 rounded transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/35 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] shadow relative"
          >
            CALIBRATE COGNITIVE LINK 
            <ArrowRight size={13} />
          </button>

        </form>

        {/* Security watermark footer */}
        <div className="flex items-center gap-2 justify-center mt-6 text-zinc-700 text-[10px] font-mono border-t border-[#121319] pt-4 select-none">
          <Terminal size={11} />
          <span>FIREWALL SECURITY ACTIVE // PROTOCOL COMPLIANT</span>
        </div>
      </motion.div>
    </div>
  );
}
