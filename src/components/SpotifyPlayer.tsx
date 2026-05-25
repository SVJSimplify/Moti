import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Music, 
  Play, 
  Pause, 
  SkipForward, 
  Volume2, 
  Wifi, 
  WifiOff, 
  Disc, 
  Radio, 
  Sliders, 
  VolumeX, 
  CheckCircle2, 
  HelpCircle,
  LogOut,
  Sparkles,
  ExternalLink,
  Laptop,
  Plus,
  Tv,
  Lock,
  Zap,
  Trash2
} from "lucide-react";

interface SpotifyUserProfile {
  display_name: string;
  id: string;
  images?: { url: string }[];
  product?: string;
  followers?: { total: number };
}

interface CuratedPlaylist {
  id: string;
  name: string;
  desc: string;
  embedId: string; // YouTube ID or Spotify URI
  synthType: "brown" | "pink" | "white" | "none";
  streamUrl?: string; // Offline fallback
  category: "YOUTUBE_PRIMARY" | "YOUTUBE_CUSTOM" | "FREE_SYNTH" | "SPOTIFY_PREMIUM" | "CUSTOM_USER";
  source: "YOUTUBE" | "SPOTIFY" | "SYNTH";
}

const DEFAULT_YOUTUBE_PLAYLISTS: CuratedPlaylist[] = [
  {
    id: "yt_lofi_girl",
    name: "Lofi Girl (Focus Stream)",
    desc: "Seamless, continuous lo-fi instrumentals engineered for long-term study endurance.",
    embedId: "jfKfPfyJRdk",
    synthType: "none",
    category: "YOUTUBE_PRIMARY",
    source: "YOUTUBE"
  },
  {
    id: "yt_synthwave",
    name: "Synthwave Beats (Sprint Core)",
    desc: "Vibrant high-intensity electronic synthesizers to boost coding speed and reaction rates.",
    embedId: "4xDzrJKXOOY",
    synthType: "none",
    category: "YOUTUBE_PRIMARY",
    source: "YOUTUBE"
  },
  {
    id: "yt_ambient",
    name: "Zen Space Ambient (Cosmic)",
    desc: "Ethereal sonic background noise and cosmic drones to enhance calm logical reasoning.",
    embedId: "WVLvMydfpS8",
    synthType: "none",
    category: "YOUTUBE_PRIMARY",
    source: "YOUTUBE"
  },
  {
    id: "yt_classical",
    name: "Alpha Classical Composition",
    desc: "Exquisite classical piano compositions to stimulate cognitive focus and retention.",
    embedId: "mYncb70ThGg",
    synthType: "none",
    category: "YOUTUBE_PRIMARY",
    source: "YOUTUBE"
  }
];

const BACKUP_SPOTIFY_PLAYLISTS: CuratedPlaylist[] = [
  {
    id: "sp_lofi_girl",
    name: "Lofi Study 2026 (Lofi Girl)",
    desc: "The premier official study beat companion for focus and deep concentration.",
    embedId: "playlist/6zCID88oNjNv9zx6puDHKj",
    synthType: "none",
    category: "SPOTIFY_PREMIUM",
    source: "SPOTIFY"
  },
  {
    id: "sp_lofi_chill",
    name: "Lofi Chill Beats",
    desc: "Relaxed vintage instrumental chill beats to calm your flow state.",
    embedId: "playlist/37i9dQZF1DWYoYGBbGKurt",
    synthType: "none",
    category: "SPOTIFY_PREMIUM",
    source: "SPOTIFY"
  },
  {
    id: "sp_heavy_focus",
    name: "Gaming Soundtrack (Hyper Focus)",
    desc: "Pulse-pounding gaming soundwaves to completely lock you into your terminal.",
    embedId: "playlist/37i9dQZF1DWTyiBJ6yEqeu",
    synthType: "none",
    category: "SPOTIFY_PREMIUM",
    source: "SPOTIFY"
  }
];

const SYNTHESIZER_STATIONS: CuratedPlaylist[] = [
  {
    id: "synth_brown",
    name: "Cognitive Brown Sound",
    desc: "Generates continuous heavy low-register frequency soundwaves to mask sudden disruptions.",
    embedId: "",
    synthType: "brown",
    category: "FREE_SYNTH",
    source: "SYNTH"
  },
  {
    id: "synth_pink",
    name: "Steady Pink Noise",
    desc: "Equally distributed noise spectral energy to override chatter or noisy environment.",
    embedId: "",
    synthType: "pink",
    category: "FREE_SYNTH",
    source: "SYNTH"
  }
];

interface SpotifyPlayerProps {
  onRewardXP?: (amount: number, reason: string) => void;
}

export default function SpotifyPlayer({ onRewardXP }: SpotifyPlayerProps = {}) {
  // Navigation & Sourcing Tabs
  const [activeDeck, setActiveDeck] = useState<"YOUTUBE" | "SYNTH" | "SPOTIFY">("YOUTUBE");
  
  // Auth Metadata State
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [spotifyUser, setSpotifyUser] = useState<SpotifyUserProfile | null>(null);
  const [apiStatus, setApiStatus] = useState<"offline" | "connecting" | "live">("offline");
  const [systemLog, setSystemLog] = useState<string>("Focus deck loaded. Selected primary YouTube stream.");

  // Playback/Embed States
  const [youtubePlaylists, setYoutubePlaylists] = useState<CuratedPlaylist[]>(DEFAULT_YOUTUBE_PLAYLISTS);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<CuratedPlaylist[]>(BACKUP_SPOTIFY_PLAYLISTS);
  
  const [selectedPlaylist, setSelectedPlaylist] = useState<CuratedPlaylist>(DEFAULT_YOUTUBE_PLAYLISTS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(50); // 0 - 100
  const [isMuted, setIsMuted] = useState(false);

  // Sync Input States
  const [isAddingPlaylist, setIsAddingPlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [newPlaylistDesc, setNewPlaylistDesc] = useState("");
  const [newPlaylistUrl, setNewPlaylistUrl] = useState("");
  const [showTutorial, setShowTutorial] = useState(false);

  // Web Audio Synthesizer Refs (Acoustic Shield)
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioWorkletNode | ScriptProcessorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const [activeSynth, setActiveSynth] = useState<string>("none");

  // Visualizer spectrum array
  const [freqBars, setFreqBars] = useState<number[]>(new Array(16).fill(5));
  const visualizerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // YouTube Playlist Availability tracking state
  const [playlistAvailability, setPlaylistAvailability] = useState<Record<string, "checking" | "available" | "unavailable">>({});

  // Auto-verify all available YouTube streams on change or load
  const playlistsLength = youtubePlaylists.length;
  useEffect(() => {
    youtubePlaylists.forEach((pl) => {
      if (pl.source !== "YOUTUBE") return;

      setPlaylistAvailability((prev) => {
        if (prev[pl.id]) return prev; // Already verifying or verified

        // Trigger individual verification safely
        (async () => {
          try {
            const res = await fetch(`/api/youtube/check?id=${encodeURIComponent(pl.embedId)}`);
            if (res.ok) {
              const data = await res.json();
              setPlaylistAvailability((inner) => ({
                ...inner,
                [pl.id]: data.available ? "available" : "unavailable"
              }));
            } else {
              setPlaylistAvailability((inner) => ({
                ...inner,
                [pl.id]: "available"
              }));
            }
          } catch (err) {
            setPlaylistAvailability((inner) => ({
              ...inner,
              [pl.id]: "available" // Quiet fallback to available on connection issues
            }));
          }
        })();

        return {
          ...prev,
          [pl.id]: "checking"
        };
      });
    });
  }, [playlistsLength]);

  // Load and mount initial caches
  useEffect(() => {
    // Load custom playlists from localStorage on mount
    const savedYt = localStorage.getItem("velocity_custom_yt_playlists");
    if (savedYt) {
      try {
        const parsed = JSON.parse(savedYt);
        setYoutubePlaylists([...DEFAULT_YOUTUBE_PLAYLISTS, ...parsed]);
      } catch (e) {
        console.error("Failed to parse custom YT", e);
      }
    }

    const savedSp = localStorage.getItem("velocity_custom_playlists");
    if (savedSp) {
      try {
        const parsed = JSON.parse(savedSp);
        setSpotifyPlaylists([...BACKUP_SPOTIFY_PLAYLISTS, ...parsed]);
      } catch (e) {
        console.error("Failed to parse custom Spotify", e);
      }
    }

    // Check storage for active spotify access tokens
    const cachedToken = localStorage.getItem("spotify_access_token");
    const expiresAt = localStorage.getItem("spotify_token_expires_at");

    if (cachedToken && expiresAt && Date.now() < Number(expiresAt)) {
      setAccessToken(cachedToken);
      fetchSpotifyProfile(cachedToken);
    }

    // Capture message event from callback popup window
    const handleSpotifyCallbackMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === "SPOTIFY_AUTH_SUCCESS") {
        const tokens = e.data.tokens;
        if (tokens.access_token) {
          localStorage.setItem("spotify_access_token", tokens.access_token);
          if (tokens.refresh_token) {
            localStorage.setItem("spotify_refresh_token", tokens.refresh_token);
          }
          localStorage.setItem("spotify_token_expires_at", String(Date.now() + tokens.expires_in * 1000));
          
          setAccessToken(tokens.access_token);
          fetchSpotifyProfile(tokens.access_token);
          setSystemLog("Spotify Connected! Audio source linked successfully.");
        }
      }
    };

    window.addEventListener("message", handleSpotifyCallbackMessage);
    return () => {
      window.removeEventListener("message", handleSpotifyCallbackMessage);
      if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
      stopSynth();
    };
  }, []);

  // Fetch profiles from official API
  const fetchSpotifyProfile = async (token: string) => {
    setApiStatus("connecting");
    try {
      const res = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSpotifyUser(data);
        setApiStatus("live");
        setSystemLog(`Linked Spotify account: ${data.display_name.toUpperCase()}.`);
      } else {
        handleDisconnect();
        setSystemLog("Spotify session expired. Using other fallback audio streams.");
      }
    } catch (e) {
      console.warn("Could not retrieve profile metadata from Spotify APIs.", e);
      setApiStatus("offline");
    }
  };

  // Disconnect secure link
  const handleDisconnect = () => {
    localStorage.removeItem("spotify_access_token");
    localStorage.removeItem("spotify_token_expires_at");
    setAccessToken(null);
    setSpotifyUser(null);
    setApiStatus("offline");
    setSystemLog("Spotify credential link disconnected.");
  };

  // Launch popup authorization sequence
  const handleConnectSpotify = async () => {
    setSystemLog("Connecting with Spotify account link...");
    try {
      const res = await fetch(`/api/auth/spotify/url?origin=${window.location.origin}`);
      const data = await res.json();

      if (data.mock || !data.url) {
        setSystemLog("Unable to connect with Spotify Auth: API Keys are unconfigured.");
        return;
      }

      const w = 550;
      const h = 650;
      const left = window.screen.width / 2 - w / 2;
      const top = window.screen.height / 2 - h / 2;
      
      const popup = window.open(
        data.url,
        "spotify_auth_handshake",
        `width=${w},height=${h},top=${top},left=${left},resizable=yes,scrollbars=yes`
      );

      if (!popup) {
        setSystemLog("Pop-up blocked! Allow pop-ups to establish Spotify integration.");
      } else {
        setSystemLog("Awaiting Spotify account authorization approval...");
      }
    } catch (e) {
      setSystemLog("Connection handshake aborted.");
    }
  };

  const getCustomPlaylists = (storageKey: string): CuratedPlaylist[] => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  };

  // Synchronize Custom Stations
  const handleAddCustomStation = (name: string, desc: string, inputUrl: string): boolean => {
    const cleanedUrl = inputUrl.trim();
    if (!cleanedUrl) return false;

    if (activeDeck === "YOUTUBE") {
      let embedId = "";
      
      // Parse YT video ID or Playlist ID
      if (cleanedUrl.includes("list=")) {
        const match = cleanedUrl.match(/[&?]list=([^&]+)/);
        if (match && match[1]) {
          embedId = `videoseries?list=${match[1]}`;
        } else {
          embedId = cleanedUrl;
        }
      } else if (cleanedUrl.includes("v=")) {
        const match = cleanedUrl.match(/[&?]v=([^&]+)/);
        if (match && match[1]) {
          embedId = match[1];
        } else {
          embedId = cleanedUrl;
        }
      } else if (cleanedUrl.includes("youtu.be/")) {
        const parts = cleanedUrl.split("youtu.be/");
        if (parts[1]) {
          embedId = parts[1].split(/[?&]/)[0];
        } else {
          embedId = cleanedUrl;
        }
      } else {
        // Assume direct ID
        embedId = cleanedUrl;
      }

      if (!embedId || embedId.length < 5) {
        setSystemLog("Invalid YouTube Video/Playlist URL or ID.");
        return false;
      }

      const newPl: CuratedPlaylist = {
        id: `yt_custom_${Date.now()}`,
        name: name.trim() || `YouTube Channel #${youtubePlaylists.filter(p => p.category === "YOUTUBE_CUSTOM").length + 1}`,
        desc: desc.trim() || `User-linked YouTube station waveform.`,
        embedId: embedId,
        synthType: "none",
        category: "YOUTUBE_CUSTOM",
        source: "YOUTUBE"
      };

      const customItems = getCustomPlaylists("velocity_custom_yt_playlists");
      const updated = [...customItems, newPl];
      localStorage.setItem("velocity_custom_yt_playlists", JSON.stringify(updated));
      setYoutubePlaylists([...DEFAULT_YOUTUBE_PLAYLISTS, ...updated]);
      setSelectedPlaylist(newPl);
      setIsPlaying(true);

      // Reward XP!
      const isFirst = localStorage.getItem("velocity_first_yt_playlist_xp") !== "true";
      if (isFirst && onRewardXP) {
        onRewardXP(150, "Synced primary YouTube soundtrack");
        localStorage.setItem("velocity_first_yt_playlist_xp", "true");
        setSystemLog("YouTube station integrated! Earned +150 EXP calibration!");
      } else {
        setSystemLog(`Loaded custom YouTube station: ${newPl.name}`);
      }
      return true;

    } else if (activeDeck === "SPOTIFY") {
      // Parse Spotify Playlist ID
      let playlistId = cleanedUrl;
      if (cleanedUrl.includes("spotify.com/playlist/")) {
        const parts = cleanedUrl.split("spotify.com/playlist/");
        if (parts[1]) {
          playlistId = parts[1].split("?")[0].split("/")[0];
        }
      } else if (cleanedUrl.includes("spotify:playlist:")) {
        playlistId = playlistId.replace("spotify:playlist:", "");
      }

      if (!playlistId || playlistId.length < 15) {
        setSystemLog("Invalid Spotify Playlist Link or ID.");
        return false;
      }

      const newPl: CuratedPlaylist = {
        id: `sp_custom_${Date.now()}`,
        name: name.trim() || `Spotify Deck #${spotifyPlaylists.filter(p => p.category === "CUSTOM_USER").length + 1}`,
        desc: desc.trim() || `User-integrated Spotify collector.`,
        embedId: `playlist/${playlistId}`,
        synthType: "none",
        category: "CUSTOM_USER",
        source: "SPOTIFY"
      };

      const customItems = getCustomPlaylists("velocity_custom_playlists");
      const updated = [...customItems, newPl];
      localStorage.setItem("velocity_custom_playlists", JSON.stringify(updated));
      setSpotifyPlaylists([...BACKUP_SPOTIFY_PLAYLISTS, ...updated]);
      setSelectedPlaylist(newPl);
      setIsPlaying(true);

      // Reward XP!
      const isFirst = localStorage.getItem("velocity_first_playlist_xp_rewarded") !== "true";
      if (isFirst && onRewardXP) {
        onRewardXP(150, "Added custom Spotify track deck");
        localStorage.setItem("velocity_first_playlist_xp_rewarded", "true");
        setSystemLog("Spotify playlist linked successfully! Earned +150 EXP!");
      } else {
        setSystemLog(`Loaded custom Spotify station: ${newPl.name}`);
      }
      return true;
    }

    return false;
  };

  // Start procedural noise generation
  const startSynth = (type: "brown" | "pink" | "white") => {
    stopSynth();
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      if (type === "white") {
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
      } else if (type === "pink") {
        let b0, b1, b2, b3, b4, b5, b6;
        b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
          output[i] *= 0.11;
          b6 = white * 0.115926;
        }
      } else if (type === "brown") {
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5;
        }
      }

      const sourceNode = ctx.createBufferSource();
      sourceNode.buffer = noiseBuffer;
      sourceNode.loop = true;

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(isMuted ? 0 : volume / 165, ctx.currentTime);

      sourceNode.connect(gainNode);
      gainNode.connect(ctx.destination);

      sourceNode.start(0);

      noiseNodeRef.current = sourceNode as any;
      gainNodeRef.current = gainNode;
      setActiveSynth(type);
      setIsPlaying(true);
      setSystemLog(`Playing continuous procedural [${type.toUpperCase()}] synthesizer emissions.`);
    } catch (e) {
      console.error("Noise Synth failure", e);
      setSystemLog("Press play to synchronize focus generator signals.");
    }
  };

  const stopSynth = () => {
    if (noiseNodeRef.current) {
      try {
        (noiseNodeRef.current as any).stop();
      } catch {}
      noiseNodeRef.current = null;
    }
    setActiveSynth("none");
    setIsPlaying(false);
  };

  // Synchronize audio modifiers
  useEffect(() => {
    const currentVol = isMuted ? 0 : volume;
    if (gainNodeRef.current && audioContextRef.current) {
      gainNodeRef.current.gain.setValueAtTime(currentVol / 165, audioContextRef.current.currentTime);
    }
  }, [volume, isMuted]);

  // Handle Play/Pause
  const handleTogglePlayback = () => {
    if (isPlaying) {
      if (selectedPlaylist.source === "SYNTH") {
        stopSynth();
      } else {
        setIsPlaying(false);
      }
    } else {
      if (selectedPlaylist.source === "SYNTH") {
        startSynth(selectedPlaylist.synthType);
      } else {
        setIsPlaying(true);
        setSystemLog(`Activating interactive player station: [${selectedPlaylist.name}].`);
      }
    }
  };

  // Trigger deck track transfers
  const handleSelectPlaylist = (pl: CuratedPlaylist) => {
    setSelectedPlaylist(pl);
    stopSynth();
    setIsPlaying(false);

    if (pl.source === "SYNTH") {
      setSystemLog(`Acoustic shield ready for: ${pl.name}.`);
    } else {
      setSystemLog(`Selected ${pl.name}. Accessing official server link...`);
    }
  };

  // Spectrum visualizer bars bounce animations
  useEffect(() => {
    if (isPlaying) {
      visualizerIntervalRef.current = setInterval(() => {
        setFreqBars(prev => prev.map(() => Math.floor(Math.random() * 19) + 3));
      }, 75);
    } else {
      if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
      setFreqBars(new Array(16).fill(5));
    }
    return () => {
      if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
    };
  }, [isPlaying]);

  return (
    <div id="spotify_widget" className="bg-[#0a0a0c] theme-bg-card border border-zinc-900 theme-border rounded-xl max-w-full overflow-hidden flex flex-col lg:flex-row shadow-lg">
      
      {/* Player Dashboard Pane */}
      <div className="flex-1 p-5 md:p-6 space-y-5 flex flex-col justify-between">
        
        {/* Header Indicator row */}
        <div className="flex items-center justify-between border-b border-zinc-900 theme-border pb-3 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gradient-to-tr theme-accent-to-success flex items-center justify-center text-black">
              <Music size={14} className="text-white animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs font-mono font-extrabold tracking-wider text-white theme-text-primary uppercase">Focus Ambiance Hub</h3>
              <span className="text-[9px] font-mono text-zinc-500 theme-text-muted uppercase">// CONSOLE SOURCE DECK CONTROL</span>
            </div>
          </div>

          {/* Core Deck Switching Tabs (Primary YouTube) */}
          <div className="flex items-center bg-[#050507] theme-bg-app p-0.5 border border-zinc-900 theme-border rounded font-mono text-[9px]">
            <button
              onClick={() => {
                setActiveDeck("YOUTUBE");
                setIsAddingPlaylist(false);
                handleSelectPlaylist(youtubePlaylists[0]);
              }}
              className={`px-2 py-1 rounded transition flex items-center gap-1 focus:outline-none ${
                activeDeck === "YOUTUBE"
                  ? "bg-cyan-950/40 text-cyan-400 theme-accent-text"
                  : "text-zinc-500 hover:text-white"
              }`}
            >
              <Tv size={10} />
              <span>YOUTUBE (FULL SESSIONS)</span>
            </button>
            <button
              onClick={() => {
                setActiveDeck("SYNTH");
                setIsAddingPlaylist(false);
                handleSelectPlaylist(SYNTHESIZER_STATIONS[0]);
              }}
              className={`px-2 py-1 rounded transition flex items-center gap-1 focus:outline-none ${
                activeDeck === "SYNTH"
                  ? "bg-cyan-950/40 text-cyan-400 theme-accent-text"
                  : "text-zinc-500 hover:text-white"
              }`}
            >
              <Sliders size={10} />
              <span>SYNTH EMISSIONS</span>
            </button>
            <button
              onClick={() => {
                setActiveDeck("SPOTIFY");
                setIsAddingPlaylist(false);
                handleSelectPlaylist(spotifyPlaylists[0]);
              }}
              className={`px-2 py-1 rounded transition flex items-center gap-1 focus:outline-none ${
                activeDeck === "SPOTIFY"
                  ? "bg-indigo-950/20 text-indigo-400 theme-accent-text"
                  : "text-zinc-500 hover:text-indigo-400"
              }`}
            >
              <Lock size={10} className="text-indigo-400" />
              <span>SPOTIFY (COMING SOON)</span>
            </button>
          </div>
        </div>

        {/* Live Video / Audio Render Container */}
        {activeDeck === "SPOTIFY" ? (
          /* Locked Spotify Dashboard Panel - COMING SOON */
          <div className="p-8 border border-dashed border-indigo-950/40 text-center rounded bg-[#040407] flex flex-col items-center justify-center space-y-4 shadow-inner">
            <div className="w-12 h-12 bg-indigo-950/20 rounded-full flex items-center justify-center border border-indigo-900/30 animate-pulse">
              <Lock size={18} className="text-indigo-400" />
            </div>
            <div className="space-y-2 max-w-md">
              <span className="text-[8px] font-mono tracking-widest text-indigo-400 font-bold uppercase block px-1.5 py-0.5 bg-indigo-950/30 rounded border border-indigo-900/45 mx-auto w-fit">🔒 COMING SOON</span>
              <h4 className="text-xs font-mono font-bold text-white uppercase tracking-widest pt-1">Spotify Playlist Sync Offline</h4>
              <p className="text-[10px] text-zinc-500 leading-relaxed font-sans">
                Full standalone integration with Spotify SDK is currently in development. To protect your authorization telemetry metrics without requiring heavy central database servers, Spotify syncing keys will launch soon in our client-side expansion.
              </p>
            </div>
          </div>
        ) : (
          /* Active Interactive Deck */
          <div>
            {selectedPlaylist.source === "YOUTUBE" && isPlaying ? (
              <div className="relative w-full h-[180px] bg-black border border-zinc-900 theme-border rounded-md overflow-hidden shadow-inner">
                {/* Embedded YouTube Station Iframe */}
                <iframe
                  src={
                    selectedPlaylist.embedId.includes("list=")
                      ? `https://www.youtube.com/embed/videoseries?list=${selectedPlaylist.embedId.split("list=")[1]}&autoplay=1&mute=0&rel=0`
                      : `https://www.youtube.com/embed/${selectedPlaylist.embedId}?autoplay=1&mute=0&rel=0`
                  }
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                  className="absolute inset-0 w-full h-full border-none rounded"
                />
              </div>
            ) : selectedPlaylist.source === "SPOTIFY" && isPlaying && selectedPlaylist.embedId ? (
              <div className="relative w-full h-[80px] bg-[#020203] theme-bg-app border border-zinc-900 theme-border rounded-md overflow-hidden shadow-inner flex items-center justify-center">
                <iframe
                  src={`https://open.spotify.com/embed/${selectedPlaylist.embedId}?utm_source=generator&theme=0`}
                  width="100%"
                  height="80"
                  frameBorder="0"
                  allowFullScreen={false}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full border-none rounded"
                />
              </div>
            ) : (
              /* Visual waveform details when player is silent */
              <div className="flex gap-4 p-4 bg-[#050506]/90 theme-bg-app rounded border border-zinc-900 theme-border items-center relative overflow-hidden">
                <div className="absolute right-3 opacity-20 bottom-2 flex gap-1 items-end h-8 pointer-events-none">
                  {freqBars.map((bar, i) => (
                    <div 
                      key={i} 
                      className="w-[2px] rounded-t transition-all duration-75 bg-cyan-500 theme-accent-border" 
                      style={{ height: `${bar}px` }}
                    />
                  ))}
                </div>

                <div className="w-11 h-11 bg-zinc-950 theme-bg-card rounded border border-zinc-800 theme-border flex items-center justify-center flex-none select-none relative">
                  {isPlaying ? (
                    <Disc className="text-cyan-400 theme-accent-text w-5 h-5 animate-spin" style={{ animationDuration: "6s" }} />
                  ) : (
                    <Music className="text-zinc-650 theme-text-muted w-4 h-4" />
                  )}
                </div>
                
                <div className="min-w-0 flex-1 space-y-0.5 text-left">
                  <span className="text-[8px] font-mono tracking-widest text-[#10b981] theme-success-text uppercase font-bold flex items-center gap-1">
                    <Sparkles size={8} /> Active Channel Base
                  </span>
                  <p className="text-xs font-bold text-white theme-text-primary tracking-tight truncate uppercase leading-tight">{selectedPlaylist.name}</p>
                  <p className="text-[10px] text-zinc-550 theme-text-muted truncate leading-relaxed">{selectedPlaylist.desc}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Informative status blocks and dynamic banners */}
        {selectedPlaylist.source === "YOUTUBE" ? (
          playlistAvailability[selectedPlaylist.id] === "unavailable" ? (
            <div className="text-[10px] p-2.5 bg-rose-950/15 border border-rose-900/30 text-rose-400 rounded font-mono leading-normal text-left flex flex-col gap-1 border-dashed">
              <span className="font-bold text-rose-300 flex items-center gap-1">⚠️ CHANNEL OFFLINE / RESTRICTED</span>
              <p className="text-[9.5px] text-zinc-400 leading-normal">
                This study stream/playlist appears to be deleted, geoblocked, or set to private. We recommend selecting another highly active stream, running procedural white synth frequencies, or linking a custom YouTube URL.
              </p>
            </div>
          ) : playlistAvailability[selectedPlaylist.id] === "checking" ? (
            <div className="text-[10px] p-2.5 bg-zinc-950 border border-zinc-900/40 text-zinc-400 rounded font-mono leading-normal text-left animate-pulse">
              🔍 Re-routing carrier wave packets. Verifying stream validation signatures...
            </div>
          ) : (
            <div className="text-[10px] p-2.5 bg-cyan-950/10 border border-cyan-900/20 text-cyan-400 theme-accent-text rounded font-mono leading-normal text-left">
              📺 <span className="font-bold">UNRESTRICTED SESSIONS ACTIVE</span>: Connected to YouTube networks. Serves stable high-fidelity focus waves!
            </div>
          )
        ) : selectedPlaylist.source === "SYNTH" ? (
          <div className="text-[10px] p-2.5 bg-emerald-950/10 border border-emerald-900/20 text-emerald-400 theme-success-text rounded font-mono leading-normal text-left">
            ⚡ <span className="font-bold">Acoustic Shield active</span>: Offline physical audio oscillator running directly on device client context.
          </div>
        ) : (
          accessToken && (
            <div className="text-[10px] p-2.5 bg-indigo-950/15 border border-indigo-900/25 text-indigo-400 rounded font-mono leading-normal text-left">
              🎵 <span className="font-bold">Spotify Linked</span>: Syncing official curated content. Please proceed using the interactive deck if playback is active.
            </div>
          )
        )}

        {/* Control Desk buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 border-t border-zinc-900/60 theme-border pt-3">
          <div className="flex items-center gap-3">
            {/* Play Button */}
            <button
              onClick={handleTogglePlayback}
              disabled={activeDeck === "SPOTIFY" && !accessToken}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition border ${
                isPlaying 
                  ? "bg-rose-950/20 text-rose-400 border-rose-900/40 hover:bg-rose-900/10" 
                  : "bg-cyan-600 text-black border-cyan-500 hover:bg-cyan-500 hover:text-black focus:outline-none disabled:opacity-30"
              }`}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
            </button>

            {/* Next playlist cue */}
            <button
              onClick={() => {
                const currentList = activeDeck === "YOUTUBE" ? youtubePlaylists : activeDeck === "SYNTH" ? SYNTHESIZER_STATIONS : spotifyPlaylists;
                const nextIndex = (currentList.indexOf(selectedPlaylist) + 1) % currentList.length;
                handleSelectPlaylist(currentList[nextIndex]);
              }}
              disabled={activeDeck === "SPOTIFY" && !accessToken}
              className="w-7 h-7 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition focus:outline-none disabled:opacity-30"
              title="Next focus station"
            >
              <SkipForward size={11} />
            </button>
          </div>

          {/* Volume Input Slider */}
          <div className="flex-1 flex items-center gap-2.5 w-full">
            <button 
              onClick={() => setIsMuted(!isMuted)} 
              className="text-zinc-500 hover:text-zinc-350 transition focus:outline-none"
            >
              {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => {
                setVolume(Number(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-full accent-cyan-500 bg-zinc-900 rounded-lg h-1.5 cursor-pointer outline-none border border-zinc-950 shadow-inner"
            />
            <span className="text-[10px] font-mono text-zinc-500 mt-0.5 min-w-[24px] text-right">{isMuted ? "0" : volume}%</span>
          </div>

          {/* Connected Profile Status Indicator */}
          {activeDeck === "SPOTIFY" && accessToken && spotifyUser && (
            <div className="flex items-center gap-1 bg-emerald-950/30 border border-emerald-900/40 px-2 py-0.5 rounded text-[8.5px] font-mono text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span>{spotifyUser.display_name.toUpperCase()}</span>
              <button onClick={handleDisconnect} title="Disconnect" className="hover:text-rose-400 ml-1.5 text-zinc-500">
                <LogOut size={9} />
              </button>
            </div>
          )}
        </div>

        {/* Diagnostics Active telemetry feed */}
        <div className="bg-[#050507] theme-bg-app border border-zinc-950 p-2 text-[9px] font-mono text-zinc-650 theme-text-muted rounded shadow-inner flex items-center gap-1.5 overflow-hidden">
          <Sliders size={10} className="text-zinc-500" />
          <span className="truncate uppercase text-left">TELEMETRY_FEED: {systemLog}</span>
        </div>

      </div>

      {/* Playlists sidebar tab list */}
      <div className="w-full lg:w-76 border-t lg:border-t-0 lg:border-l border-zinc-900 theme-border bg-[#070709] theme-bg-card p-4 md:p-5 flex flex-col gap-4">
        
        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 theme-text-secondary flex items-center gap-1 justify-center lg:justify-start">
          <Disc size={11} className="text-cyan-500 theme-accent-text" /> 
          <span>Focus Playlists Deck</span>
        </p>

        {isAddingPlaylist ? (
          <div className="bg-[#050507] theme-bg-app p-3 border border-zinc-900 theme-border rounded space-y-3 font-mono flex flex-col justify-between h-full min-h-[300px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-cyan-400 theme-accent-text uppercase tracking-widest">Link Custom Wave</span>
                <button 
                  onClick={() => {
                    setIsAddingPlaylist(false);
                    setShowTutorial(false);
                  }}
                  className="text-[9px] text-zinc-500 hover:text-white uppercase transition-colors focus:outline-none"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-2 text-left">
                <div>
                  <label className="text-[8px] text-zinc-500 uppercase block mb-1">Station Title</label>
                  <input
                    type="text"
                    required
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder={activeDeck === "YOUTUBE" ? "e.g. Synthwave Study Run" : "e.g. My Gym Playlist"}
                    className="w-full bg-[#020203] border border-zinc-850 rounded p-1.5 text-[10px] text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="text-[8px] text-zinc-500 uppercase block mb-1">Station Description</label>
                  <input
                    type="text"
                    value={newPlaylistDesc}
                    onChange={(e) => setNewPlaylistDesc(e.target.value)}
                    placeholder="e.g. Deep continuous study waveforms."
                    className="w-full bg-[#020203] border border-zinc-850 rounded p-1.5 text-[10px] text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[8px] text-zinc-500 uppercase block">
                      {activeDeck === "YOUTUBE" ? "YouTube Video/Playlist Link" : "Spotify URL or ID"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowTutorial(!showTutorial)}
                      className="text-[8px] text-cyan-400 hover:text-cyan-200 underline flex items-center gap-0.5 focus:outline-none"
                    >
                      <HelpCircle size={8} /> {showTutorial ? "Hide Tutorial" : "How to link?"}
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={newPlaylistUrl}
                    onChange={(e) => setNewPlaylistUrl(e.target.value)}
                    placeholder={activeDeck === "YOUTUBE" ? "Paste watch link or playlist URL..." : "Paste Spotify URL..."}
                    className="w-full bg-[#020203] border border-zinc-850 rounded p-1.5 text-[10px] text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>
              </div>

              {showTutorial && (
                <div className="bg-[#020203] border border-zinc-950 p-2 text-[8.5px] text-zinc-400 leading-normal space-y-1 rounded text-left">
                  <p className="text-white font-semibold flex items-center gap-1 font-mono">
                    <Sparkles size={8} className="text-cyan-400" /> Tutorial
                  </p>
                  {activeDeck === "YOUTUBE" ? (
                    <>
                      <p>1. Open YouTube, select your favorite focus stream or study playlist.</p>
                      <p>2. Copy the URL from the browser address bar.</p>
                      <p>3. Paste it above and click Link Station. First time awards <span className="text-emerald-400 font-bold">+150 EXP Calibration Points</span>!</p>
                    </>
                  ) : (
                    <>
                      <p>1. Open Spotify, find your favorite focus board.</p>
                      <p>2. Select <span className="text-zinc-200">Share</span> → <span className="text-zinc-200">Copy link to playlist</span>.</p>
                      <p>3. Paste the link above. Unlocks first-time <span className="text-emerald-400 font-bold">+150 EXP Points</span>!</p>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (!newPlaylistUrl) {
                  setSystemLog("Input error: Link or ID target is required.");
                  return;
                }
                const ok = handleAddCustomStation(newPlaylistName, newPlaylistDesc, newPlaylistUrl);
                if (ok) {
                  setNewPlaylistName("");
                  setNewPlaylistDesc("");
                  setNewPlaylistUrl("");
                  setIsAddingPlaylist(false);
                  setShowTutorial(false);
                }
              }}
              className="w-full bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white font-mono font-bold py-1.5 rounded text-[9.5px] uppercase tracking-wider transition-all mt-3 focus:outline-none"
            >
              Verify & Secure Link
            </button>
          </div>
        ) : (
          <>
            {/* Playlist selections tab panel dividing by current selection category */}
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[260px] pr-0.5 style-scrollbar flex-grow">
              
              {/* Render lists based on active chosen tab */}
              {activeDeck === "YOUTUBE" && (
                <>
                  {/* YouTube Curated channels list */}
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-cyan-500 theme-accent-text font-bold tracking-widest block uppercase px-1 text-left">📺 YouTube Streams (Primary)</span>
                    {youtubePlaylists.map((pl) => (
                      <div
                        key={pl.id}
                        className={`p-2 rounded border transition duration-150 flex items-center justify-between gap-1 w-full text-left relative font-mono group ${
                          selectedPlaylist.id === pl.id 
                            ? "bg-cyan-950/20 border-cyan-800/40 text-cyan-400 theme-accent-text" 
                            : "bg-[#040405] theme-bg-app border-zinc-950 hover:bg-[#070709] hover:border-zinc-900 text-zinc-400"
                        }`}
                      >
                        <button
                          onClick={() => handleSelectPlaylist(pl)}
                          className="w-full text-left flex flex-col focus:outline-none"
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[9.5px] font-bold tracking-tight uppercase truncate max-w-[110px] sm:max-w-[130px]">{pl.name}</span>
                            {playlistAvailability[pl.id] === "checking" && (
                              <span className="text-[7px] bg-zinc-900 border border-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded font-normal animate-pulse">CHECKING...</span>
                            )}
                            {playlistAvailability[pl.id] === "unavailable" && (
                              <span className="text-[7.5px] bg-rose-955/40 border border-rose-800/40 text-rose-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-0.5">⚠️ OFFLINE</span>
                            )}
                            {(playlistAvailability[pl.id] === "available" || !playlistAvailability[pl.id]) && (
                              <span className="text-[7px] bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider">● ACTIVE</span>
                            )}
                          </div>
                          <p className="text-[8.5px] text-zinc-550 leading-relaxed truncate mt-0.5">{pl.desc}</p>
                        </button>
                        
                        {pl.category === "YOUTUBE_CUSTOM" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const customList = getCustomPlaylists("velocity_custom_yt_playlists").filter(p => p.id !== pl.id);
                              localStorage.setItem("velocity_custom_yt_playlists", JSON.stringify(customList));
                              setYoutubePlaylists([...DEFAULT_YOUTUBE_PLAYLISTS, ...customList]);
                              if (selectedPlaylist.id === pl.id) {
                                setSelectedPlaylist(DEFAULT_YOUTUBE_PLAYLISTS[0]);
                              }
                              setSystemLog("Deleted custom YouTube station.");
                            }}
                            className="text-zinc-650 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none"
                            title="Delete Station"
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {activeDeck === "SYNTH" && (
                <>
                  {/* Procedural Synthesizers */}
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-emerald-400 theme-success-text font-bold tracking-widest block uppercase px-1 text-left">🧘 Audio Shield Oscillation</span>
                    {SYNTHESIZER_STATIONS.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={() => handleSelectPlaylist(pl)}
                        className={`p-2 text-left rounded border transition duration-150 flex flex-col gap-0.5 font-mono w-full focus:outline-none ${
                          selectedPlaylist.id === pl.id 
                            ? "bg-emerald-950/20 border-emerald-800/40 text-emerald-400" 
                            : "bg-[#040405] theme-bg-app border-zinc-950 hover:bg-[#070709] hover:border-zinc-900 text-zinc-400"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[9.5px] font-bold tracking-tight uppercase truncate">{pl.name}</span>
                          <span className="text-[7px] bg-emerald-900/20 border border-emerald-800/40 text-emerald-400 px-1 rounded font-normal">SYNTH</span>
                        </div>
                        <p className="text-[8.5px] text-zinc-550 leading-relaxed truncate mt-0.5">{pl.desc}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeDeck === "SPOTIFY" && (
                <div className="p-4 border border-dashed border-indigo-950/30 bg-[#040406] rounded text-center space-y-1.5 font-mono">
                  <span className="text-[8px] tracking-wider text-indigo-400 font-bold block uppercase">LOCK STATUS: SECURE</span>
                  <p className="text-[9px] text-zinc-550 leading-normal">
                    Interactive playlist indexes are offline. Standard classical and lofi ambient tracks are accessible through the custom YouTube deck inside normal parameters.
                  </p>
                </div>
              )}

            </div>

            {/* Embed Custom Stations action button (Only appropriate tabs) */}
            {(activeDeck === "YOUTUBE") && (
              <button
                onClick={() => setIsAddingPlaylist(true)}
                className="w-full border border-dashed border-zinc-800 hover:border-emerald-500/40 text-zinc-500 hover:text-emerald-400 bg-zinc-950/20 hover:bg-emerald-950/5 py-1.5 rounded text-[9px] font-mono transition duration-300 uppercase tracking-widest flex items-center justify-center gap-1 focus:outline-none"
              >
                <Plus size={10} className="text-emerald-500" /> 
                <span>Sync Custom {activeDeck} (+150 XP)</span>
              </button>
            )}

            {/* Telemetry Status indicator box */}
            <div className="w-full h-16 bg-[#020203] theme-bg-app border border-zinc-950 rounded flex items-center justify-center relative shadow-inner p-3 text-center font-mono select-none">
              {isPlaying ? (
                <div className="space-y-1">
                  <span className="text-[9px] text-emerald-400 theme-success-text uppercase tracking-widest font-bold block animate-ping" style={{ animationDuration: "3s" }}>
                    ● ACOUSTIC WAVEFLOW EMITTING
                  </span>
                  <p className="text-[8px] text-zinc-550 theme-text-muted uppercase leading-relaxed font-semibold">Active signal masking surrounding room and office distractions.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="text-[9px] text-zinc-500 theme-text-muted uppercase tracking-widest font-bold block">
                    ● TELEMETRY DECK RECRUITED
                  </span>
                  <p className="text-[8px] text-zinc-500 theme-text-muted uppercase leading-relaxed">Choose a core or source to propagate concentration waves.</p>
                </div>
              )}
            </div>
          </>
        )}

      </div>

    </div>
  );
}
