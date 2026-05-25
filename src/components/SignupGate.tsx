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
  ArrowRight,
  Database,
  Upload,
  UserCheck,
  Zap,
  Award
} from "lucide-react";
import { UserSession } from "../types";
import { getSecureItem, setSecureItem } from "../lib/secureStorage";

interface SignupGateProps {
  onCompleteAuth: (
    session: UserSession,
    customStats?: any,
    customTasks?: any[],
    customHistory?: any[]
  ) => void;
}

interface SavedProfileInfo {
  name: string;
  level: number;
  rank: string;
  points: number;
}

export default function SignupGate({ onCompleteAuth }: SignupGateProps) {
  const [authMode, setAuthMode] = useState<"login" | "signup" | "forgot">("login");
  const [securityMessage, setSecurityMessage] = useState<{ text: string; type: "error" | "info" | "success" } | null>(null);

  // Common inputs
  const [name, setName] = useState("");
  const [passcode, setPasscode] = useState("");

  // Signup-only inputs
  const [email, setEmail] = useState("");
  const [age, setAge] = useState<number | "">("");
  const [goals, setGoals] = useState("");
  
  // Recovery inputs
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveredPasscode, setRecoveredPasscode] = useState<string | null>(null);
  
  // Bot checks (Signup-only)
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const [mathNum1, setMathNum1] = useState(0);
  const [mathNum2, setMathNum2] = useState(0);
  const [mathInput, setMathInput] = useState("");
  const [affirmChecked, setAffirmChecked] = useState(false);
  const mountTimeRef = useRef<number>(0);

  // Saved operator profiles found locally on browser
  const [savedProfiles, setSavedProfiles] = useState<SavedProfileInfo[]>([]);

  // Initialize bot challenges on load or when resetting signup parameters
  const generateChallenges = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let token = "";
    for (let i = 0; i < 5; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaCode(`V-` + token);

    setMathNum1(Math.floor(Math.random() * 9) + 4);
    setMathNum2(Math.floor(Math.random() * 8) + 3);
    
    setCaptchaInput("");
    setMathInput("");
  };

  // Scan local storage for user profiles so they can easily re-login
  const scanSavedProfiles = () => {
    try {
      const detected: SavedProfileInfo[] = [];
      // Loop keys to find velocity_stats_*
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("velocity_stats_")) {
          const rawName = key.replace("velocity_stats_", "");
          const rawStats = localStorage.getItem(key);
          if (rawStats) {
            if (rawStats.startsWith("encv1:")) {
              // Encrypted secure storage representation
              // Level and rank are securely locked away on-client
              detected.push({
                name: rawName,
                level: 0, 
                rank: "Encrypted Keys [🔒]",
                points: 0
              });
            } else {
              try {
                const parsed = JSON.parse(rawStats);
                detected.push({
                  name: rawName,
                  level: parsed.level || 1,
                  rank: parsed.rank || "Slate",
                  points: parsed.rankPoints || 0
                });
              } catch {}
            }
          }
        }
      }
      setSavedProfiles(detected);
    } catch (e) {
      console.warn("Could not parse other user profiles.", e);
    }
  };

  useEffect(() => {
    mountTimeRef.current = Date.now();
    generateChallenges();
    scanSavedProfiles();
  }, []);

  // When clicking on a pre-existing profile card matching machine records
  const handleSelectLocalProfile = (profileName: string) => {
    setName(profileName);
    setSecurityMessage({ text: "Profile selected. Re-enter secret passkey to restore link.", type: "info" });
  };

  // Upload/Import raw JSON file backup logic
  const handleJSONImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileReader = new FileReader();
    fileReader.onload = (event) => {
      try {
        const raw = event.target?.result as string;
        const backup = JSON.parse(raw);
        if (backup && backup.session && backup.session.name && backup.session.passcode) {
          setSecurityMessage({ text: "Core decrypted. Initializing linked operator...", type: "success" });
          setTimeout(() => {
            onCompleteAuth(backup.session, backup.stats, backup.tasks, backup.history);
          }, 600);
        } else {
          setSecurityMessage({ text: "Defective Core format. Verification properties absent.", type: "error" });
        }
      } catch {
        setSecurityMessage({ text: "File decode defect. Confirm JSON alignment.", type: "error" });
      }
    };
    fileReader.readAsText(file);
  };

  // Handle LOGIN authentication attempt
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage(null);

    if (!name.trim()) {
      setSecurityMessage({ text: "Operator identifier signature required.", type: "error" });
      return;
    }
    if (!passcode) {
      setSecurityMessage({ text: "Secret passcode verified verification failed.", type: "error" });
      return;
    }

    try {
      // 1. Try server-side validation check
      const response = await fetch("/api/profiles/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), passcode: passcode })
      });

      if (response.ok) {
        const payload = await response.json();
        setSecurityMessage({ text: "Cloud sync auth cleared. Operator link re-established.", type: "success" });
        setTimeout(() => {
          onCompleteAuth(payload.session, payload.stats, payload.tasks, payload.history);
        }, 600);
        return;
      }
    } catch (err) {
      console.warn("Could not reach synchronization server. Falling back to secure local sandbox lookup.");
    }

    // 2. Local fallback verification matching local storage records
    const userSlug = name.trim().toLowerCase();
    
    // We can verify if the profile has user stats (raw or encrypted)
    const localSavedStats = localStorage.getItem(`velocity_stats_${userSlug}`);
    
    if (localSavedStats) {
      // Look for session backup securely
      let sessionData: UserSession | null = null;
      try {
        const encryptedSession = getSecureItem<UserSession>("velocity_session");
        if (encryptedSession && encryptedSession.name.trim().toLowerCase() === userSlug && encryptedSession.passcode === passcode) {
          sessionData = encryptedSession;
        }
      } catch (err) {
        // Fallback to legcay plaintext check
        const sessionString = localStorage.getItem(`velocity_session`);
        if (sessionString) {
          try {
            const parsed = JSON.parse(sessionString);
            if (parsed.name.trim().toLowerCase() === userSlug && parsed.passcode === passcode) {
              sessionData = parsed;
            }
          } catch {}
        }
      }

      // Load matching datasets Decrypted using password verification
      let customStats: any = null;
      let customTasks: any[] | undefined = undefined;
      let customHistory: any[] | undefined = undefined;

      try {
        customStats = getSecureItem<any>(`velocity_stats_${userSlug}`, passcode);
        customTasks = getSecureItem<any[]>(`velocity_tasks_${userSlug}`, passcode) || undefined;
        customHistory = getSecureItem<any[]>(`velocity_history_${userSlug}`, passcode) || undefined;
      } catch (authErr) {
        // Password is likely incorrect if decryption throws on secure encrypted profile!
        if (localSavedStats.startsWith("encv1:")) {
          setSecurityMessage({
            text: "Access credentials reject: secure passcode signature mismatch or local files corrupt.",
            type: "error"
          });
          return;
        }

        // Plaintext legacy fallback
        const rawStats = localStorage.getItem(`velocity_stats_${userSlug}`);
        if (rawStats) {
          try { customStats = JSON.parse(rawStats); } catch {}
        }
        const rawTasks = localStorage.getItem(`velocity_tasks_${userSlug}`);
        if (rawTasks) {
          try { customTasks = JSON.parse(rawTasks); } catch {}
        }
        const rawHistory = localStorage.getItem(`velocity_history_${userSlug}`);
        if (rawHistory) {
          try { customHistory = JSON.parse(rawHistory); } catch {}
        }
      }

      // If generic match isn't there, reconstruct dynamic credentials fallback
      if (!sessionData) {
        sessionData = {
          name: name.trim(),
          age: 25,
          goals: "Restored from local terminal databases",
          signupTime: new Date().toISOString(),
          secureToken: `SEC-CAL-${Math.floor(Math.random() * 89900)}-RESTORED`,
          passcode: passcode
        };
      }

      setSecurityMessage({ text: "Offline signature cleared. Restored database.", type: "success" });
      setTimeout(() => {
        onCompleteAuth(sessionData!, customStats, customTasks, customHistory);
      }, 500);
    } else {
      setSecurityMessage({
        text: "Could not restore profile. Signature is not recognized offline. Double-check passcode or register profile.",
        type: "error"
      });
    }
  };

  // Handle FORGOT PASSWORD / PASSCODE RECOVERY
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage(null);
    setRecoveredPasscode(null);

    if (!name.trim()) {
      setSecurityMessage({ text: "Operator signature name required.", type: "error" });
      return;
    }
    if (!recoveryEmail.trim() || !recoveryEmail.includes("@")) {
      setSecurityMessage({ text: "A valid secure email format is required to lookup authorization hashes.", type: "error" });
      return;
    }

    try {
      const response = await fetch("/api/profiles/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: recoveryEmail.trim() })
      });

      if (response.ok) {
        const payload = await response.json();
        setSecurityMessage({
          text: payload.message || "Decryption cleared! Stored credentials recovered safely.",
          type: "success"
        });
        setRecoveredPasscode(payload.passcode);
      } else {
        const errorData = await response.json();
        setSecurityMessage({
          text: errorData.error || "Decryption failed: Credentials signatures mismatched.",
          type: "error"
        });
      }
    } catch (err) {
      setSecurityMessage({
        text: "Database offline. Check link interface connectivity.",
        type: "error"
      });
    }
  };

  // Handle SIGN UP profile creation
  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage(null);

    // Baseline validations
    if (!name.trim()) {
      setSecurityMessage({ text: "Operator name required.", type: "error" });
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setSecurityMessage({ text: "A valid email specification is required for emergency passcode recovery.", type: "error" });
      return;
    }
    if (!passcode || passcode.length < 4) {
      setSecurityMessage({ text: "Secure passcode must be at least 4 symbols.", type: "error" });
      return;
    }
    if (!age || age < 12 || age > 110) {
      setSecurityMessage({ text: "Introduce absolute age metrics (years 12-110). Input required.", type: "error" });
      return;
    }
    if (!goals.trim() || goals.trim().length < 15) {
      setSecurityMessage({ text: "Operator performance motivation is brief (Min 15 chars required).", type: "error" });
      return;
    }

    // Bot check timing trigger
    const timeSpentMs = Date.now() - mountTimeRef.current;
    if (timeSpentMs < 3000) {
      setSecurityMessage({
        text: "⚡ HACK ATTACK DETECTED: Form filled extremely rapidly. Human delay bypass unverified.",
        type: "info"
      });
      generateChallenges();
      return;
    }

    // CAPTCHA dynamic validation
    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setSecurityMessage({
        text: "❌ SECURITY SEAL MISMATCH: Distortion audit mismatched. Reloading secure seeds.",
        type: "error"
      });
      generateChallenges();
      return;
    }

    // Arithmetic solver challenge
    const calculatedSum = mathNum1 + mathNum2;
    if (parseInt(mathInput, 10) !== calculatedSum) {
      setSecurityMessage({
        text: "❌ COGNITIVE CHALLENGE FAIL: Human logic sum failed. Resetting challenge key.",
        type: "error"
      });
      generateChallenges();
      return;
    }

    // Humans confirm checkbox
    if (!affirmChecked) {
      setSecurityMessage({
        text: "❌ EXPLICIT AFFIRMATION REQUIRED: Mark user confirmation agreement checklist box.",
        type: "error"
      });
      return;
    }

    // Create a secure operator session object
    const uniqueSessionToken = `SEC-CAL-${Math.floor(Math.random() * 89999 + 10000)}-${Math.random().toString(36).substring(3, 8).toUpperCase()}`;
    const userSessionData: UserSession = {
      name: name.trim(),
      email: email.trim(),
      age: Number(age),
      goals: goals.trim(),
      signupTime: new Date().toISOString(),
      secureToken: uniqueSessionToken,
      passcode: passcode
    };

    // Auto-save snapshots server-side globally
    fetch("/api/profiles/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        passcode: passcode,
        goals: goals.trim(),
        age: Number(age),
        email: email.trim(),
        signupTime: userSessionData.signupTime,
        secureToken: uniqueSessionToken
      })
    }).catch(() => {});

    setSecurityMessage({ text: "Profile calibrated! Access established.", type: "success" });
    setTimeout(() => {
      onCompleteAuth(userSessionData);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#040406] text-[#e3e4e6] flex items-center justify-center p-4 md:p-8 relative overflow-hidden font-sans select-none antialiased">
      {/* Blurred neon cyber-accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-cyan-950/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-rose-950/5 blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-[#0b0c0f] border border-zinc-90 w bg-gradient-to-b from-[#0e0f14] to-[#08090c] p-6 md:p-8 rounded-xl shadow-2xl relative"
      >
        {/* Terminal Header */}
        <div className="flex items-center justify-between border-b border-zinc-805 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Lock className="text-cyan-500 w-4 h-4" />
            <span className="text-[10px] font-mono tracking-[0.2em] font-medium text-cyan-400">IDENTITY REGISTRY GATEWAY</span>
          </div>
          <span className="text-[9px] font-mono text-zinc-650">// PORT_3000_CORE</span>
        </div>

        {/* Dual-Mode Auth Switch Tabs */}
        <div className="grid grid-cols-2 bg-[#060608] p-1 border border-zinc-900 rounded-md mb-6 font-mono text-xs text-center">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setSecurityMessage(null);
            }}
            className={`py-2 px-3 rounded transition-all duration-200 uppercase tracking-widest ${
              authMode === "login" 
                ? "bg-cyan-950/40 border border-cyan-800/35 text-cyan-400" 
                : "text-zinc-550 hover:text-zinc-300"
            }`}
          >
            LOG IN SIGNATURE
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("signup");
              setSecurityMessage(null);
              generateChallenges();
            }}
            className={`py-2 px-3 rounded transition-all duration-200 uppercase tracking-widest ${
              authMode === "signup" 
                ? "bg-cyan-950/40 border border-cyan-800/35 text-cyan-400" 
                : "text-zinc-550 hover:text-zinc-300"
            }`}
          >
            CALIBRATE PROFILE
          </button>
        </div>

        <div className="space-y-1 mb-5">
          <h2 className="text-lg md:text-xl font-light tracking-tight text-white uppercase font-display">
            {authMode === "login" 
              ? "RE-ESTABLISH COGNITIVE LINK" 
              : authMode === "signup" 
              ? "OPERATOR CALIBRATION" 
              : "CREDENTIAL RETRIEVAL SYSTEM"}
          </h2>
          <p className="text-[11px] text-zinc-500 leading-normal">
            {authMode === "login" 
              ? "Input details below to restore access, or upload your secure Identity Core backup file directly."
              : authMode === "signup"
              ? "Generate an operator profile to synchronize tracking benchmarks and claim completed tasks proofs."
              : "Verify your operator signature alongside your registered recovery email to decrypt your passcode credentials."}
          </p>
        </div>

        {/* --- LOGIN MODE PANEL --- */}
        {authMode === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-3.5">
              
              {/* Operator Name Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <User size={11} className="text-zinc-500" />
                  Operator Identifier Signature
                </label>
                <input
                  required
                  type="text"
                  autoComplete="off"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Marcus Aurelius"
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 font-mono"
                />
              </div>

              {/* Secure Private Passphrase */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                    <Lock size={11} className="text-zinc-500" />
                    Security Passcode / Secret Key
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("forgot");
                      setSecurityMessage(null);
                      setRecoveredPasscode(null);
                    }}
                    className="text-[9.5px] font-mono text-cyan-400 hover:text-cyan-300 underline uppercase tracking-wider transition"
                  >
                    Forgot passcode?
                  </button>
                </div>
                <input
                  required
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 font-mono"
                />
              </div>

            </div>

            {/* Quick-restructuring file backup import option */}
            <div className="p-3 bg-zinc-950/65 border border-zinc-900 rounded flex items-center justify-between text-xs font-mono">
              <span className="text-[10px] text-zinc-500 uppercase flex items-center gap-1.5">
                <Database size={12} className="text-zinc-650" />
                Or restructure from file backup:
              </span>
              <label className="cursor-pointer py-1 px-2.5 bg-zinc-900 text-[10px] hover:bg-zinc-800 border border-zinc-800 text-cyan-400 rounded transition flex items-center gap-1">
                <Upload size={10} />
                DECRYPT BACKUP
                <input
                  type="file"
                  accept=".json"
                  onChange={handleJSONImport}
                  className="hidden"
                />
              </label>
            </div>

            {/* Local Profiles on this computer */}
            {savedProfiles.length > 0 && (
              <div className="space-y-1.5 mt-2">
                <span className="text-[9px] font-mono text-zinc-550 block uppercase tracking-wider">Profiles logged on this computer:</span>
                <div className="grid grid-cols-2 gap-2 max-h-[85px] overflow-y-auto pr-1">
                  {savedProfiles.map((prof) => (
                    <button
                      key={prof.name}
                      type="button"
                      onClick={() => handleSelectLocalProfile(prof.name)}
                      className={`flex items-start justify-between p-2 rounded border bg-[#060608] text-left transition hover:border-cyan-500/30 ${
                        name.toLowerCase() === prof.name.toLowerCase() ? "border-cyan-500/40 bg-cyan-950/10" : "border-zinc-900"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] text-zinc-300 font-mono font-semibold truncate uppercase">{prof.name}</p>
                        <p className="text-[8px] text-zinc-550 font-mono mt-0.5">Lv. {prof.level} // {prof.rank}</p>
                      </div>
                      <ArrowRight size={10} className="text-zinc-600 self-center" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold tracking-wider py-3 px-4 rounded transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/35 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] shadow relative"
            >
              ESTABLISH COGNITIVE LINK 
              <ArrowRight size={13} />
            </button>
          </form>
        )}

        {/* --- SIGN UP MODE PANEL --- */}
        {authMode === "signup" && (
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <div className="space-y-3">
              
              {/* Operator Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <User size={11} className="text-zinc-500" />
                  Intel Signature Name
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

              {/* Secure passcode */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <Lock size={11} className="text-zinc-500" />
                  Secure Passkey / Password
                </label>
                <input
                  required
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="At least 4 alphanumeric characters..."
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800"
                />
              </div>

              {/* Secure Email for recovery */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <span className="text-cyan-500">@</span>
                  Emergency Recovery Email Address
                </label>
                <input
                  required
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. operator@agency.com"
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Physical Age */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                    <Calendar size={11} className="text-zinc-500" />
                    Physical Age
                  </label>
                  <input
                    required
                    type="number"
                    min="12"
                    max="110"
                    value={age}
                    onChange={(e) => setAge(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="Years"
                    className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800"
                  />
                </div>

                {/* Secure Target goals descriptor length check */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                    <Target size={11} className="text-zinc-500" />
                    Focus Motivation Length
                  </label>
                  <div className="w-full bg-zinc-950 border border-zinc-900 rounded py-2 px-3 text-center text-xs font-mono text-zinc-400 flex items-center justify-between">
                    <span>Motivation status:</span>
                    <span className={goals.trim().length >= 15 ? "text-emerald-400 font-bold" : "text-yellow-500"}>
                      {goals.trim().length}/15 Symbols
                    </span>
                  </div>
                </div>
              </div>

              {/* Inquiry Goals */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  Performance Goals & Ambition
                </label>
                <textarea
                  required
                  rows={2}
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="Indicate what target skills you seek to forge and why accountability metrics matter to you..."
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-1.8 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 resize-none leading-relaxed"
                />
              </div>

            </div>

            {/* PHYSICAL COGNITIVE ROBOT DETECTOR */}
            <div className="bg-[#07080a] border border-zinc-805 rounded-lg p-3.5 space-y-3">
              
              <div className="flex items-center gap-1.5 border-b border-zinc-900 pb-2">
                <Fingerprint className="text-cyan-500 w-3.5 h-3.5" />
                <span className="text-[10px] font-mono font-semibold uppercase text-cyan-400 tracking-wider">Antiscripting Verification Field</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Visual Distortion code */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[8px] font-mono text-zinc-550">
                    <span>SEAL KEY:</span>
                    <button 
                      type="button" 
                      onClick={generateChallenges}
                      className="hover:text-cyan-400 transition"
                      title="Regenerate challenges code"
                    >
                      <RefreshCw size={8} />
                    </button>
                  </div>
                  
                  <div className="bg-zinc-950 border border-zinc-900 flex items-center justify-center py-1.5 px-2 rounded-sm select-none font-mono text-cyan-500 font-semibold tracking-widest text-[11px] skew-x-3 text-center shadow-inner relative overflow-hidden">
                    {captchaCode}
                  </div>

                  <input
                    required
                    type="text"
                    autoComplete="off"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="Enter audit key"
                    className="w-full bg-[#030303] border border-zinc-855 rounded py-1 px-2 font-mono text-[9px] text-center text-white placeholder-zinc-750 uppercase focus:outline-none"
                  />
                </div>

                {/* Math Logic solver */}
                <div className="space-y-1">
                  <span className="text-[8px] font-mono text-zinc-550 block uppercase">ORGANIC AUDIT CHECK:</span>
                  
                  <div className="bg-zinc-950 border border-zinc-900 flex items-center justify-center py-1.5 px-2 rounded-sm select-none font-mono text-zinc-400 font-medium tracking-wide text-[11px] text-center shadow-inner relative overflow-hidden">
                    {mathNum1} + {mathNum2} = ?
                  </div>

                  <input
                    required
                    type="number"
                    value={mathInput}
                    onChange={(e) => setMathInput(e.target.value)}
                    placeholder="Answer numerical audit"
                    className="w-full bg-[#030303] border border-zinc-855 rounded py-1 px-2 font-mono text-[9px] text-center text-white placeholder-zinc-750 focus:outline-none"
                  />
                </div>
              </div>

              {/* Cognitive Agreement Checkbox */}
              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={affirmChecked}
                  onChange={() => setAffirmChecked(!affirmChecked)}
                  className="mt-0.5 accent-cyan-500 bg-[#030303] rounded border-zinc-855 flex-none"
                />
                <span className="text-[9px] font-mono text-zinc-500 hover:text-zinc-450 transition leading-relaxed">
                  I certify that I am a cognitive living organism, fully willing to bind current completed exercises to my accountable identity scorecard.
                </span>
              </label>

            </div>

            {/* Calibration Submit Button */}
            <button
              type="submit"
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold tracking-wider py-3 px-4 rounded transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/35 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] shadow relative"
            >
              INITIALIZE IDENTITY LINK 
              <ArrowRight size={13} />
            </button>
          </form>
        )}

        {/* --- FORGOT PASSWORD MODE PANEL --- */}
        {authMode === "forgot" && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="space-y-3.5">
              
              {/* Operator Name Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <User size={11} className="text-zinc-500" />
                  Operator Identifier Signature
                </label>
                <input
                  required
                  type="text"
                  autoComplete="off"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Marcus Aurelius"
                  className="w-full bg-[#050505] border border-zinc-805 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-800 font-mono"
                />
              </div>

              {/* Recovery Email Address */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5 uppercase font-medium">
                  <span className="text-cyan-500">@</span>
                  Registered Recovery Email Address
                </label>
                <input
                  required
                  type="email"
                  autoComplete="off"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="e.g. operator@agency.com"
                  className="w-full bg-[#050505] border border-zinc-855 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition duration-300 placeholder-zinc-805 font-mono"
                />
              </div>

            </div>

            {/* Decrypted passcode on-screen layout */}
            {recoveredPasscode && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-cyan-950/20 border border-cyan-800/40 rounded-lg text-center space-y-2"
              >
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400 block font-medium">DECRYPTED PASSPHRASE</span>
                <div className="py-2 px-3 bg-[#050505] border border-cyan-900/40 rounded font-mono text-base font-bold tracking-[0.25em] text-cyan-300 select-all max-w-xs mx-auto">
                  {recoveredPasscode}
                </div>
                <p className="text-[8.5px] font-mono text-zinc-500 leading-normal">Identity decrypted successfully. Copy the key now and proceed to login terminal.</p>
              </motion.div>
            )}

            {/* Submit and Control buttons */}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold tracking-wider py-3 px-4 rounded transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/35 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] shadow relative"
              >
                DECRYPT CREDENTIALS
                <ArrowRight size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setSecurityMessage(null);
                  setRecoveredPasscode(null);
                }}
                className="w-full bg-[#060608] hover:bg-zinc-900 border border-zinc-855 text-zinc-400 hover:text-white font-mono text-[9px] tracking-widest py-2.5 px-4 rounded transition-all duration-300 flex items-center justify-center gap-2"
              >
                RETURN TO COGNITIVE LOGIN
              </button>
            </div>
          </form>
        )}

        {/* Status validation messages banner */}
        <AnimatePresence mode="wait">
          {securityMessage && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`flex gap-2 p-3 mt-4 border rounded text-[11px] font-mono leading-relaxed ${
                securityMessage.type === "error" 
                  ? "bg-rose-950/25 border-rose-900/40 text-rose-450" 
                  : securityMessage.type === "success"
                  ? "bg-emerald-950/25 border-emerald-900/40 text-emerald-400"
                  : "bg-cyan-950/25 border-cyan-900/40 text-cyan-400"
              }`}
            >
              <ShieldAlert size={14} className="flex-none mt-0.5" />
              <span>{securityMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Security watermark footer */}
        <div className="flex items-center gap-2 justify-center mt-6 text-zinc-700 text-[9px] font-mono border-t border-[#121319] pt-4 select-none">
          <Terminal size={11} />
          <span>CYBER FIREWALL V.9.4 ACTIVE // INTEL CALIBRATION UNIT</span>
        </div>
      </motion.div>
    </div>
  );
}
