import { FormEvent, useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playNoise, stopNoise, youtubeEmbed } from "../lib/sound";

const LOFI = "https://www.youtube.com/watch?v=jfKfPfyJRdk";
type Pick = "off" | "road" | "rain" | "youtube";

export default function Sound() {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Pick>("off");
  const [url, setUrl] = useState("");
  const [embed, setEmbed] = useState("");
  const [error, setError] = useState("");

  useEffect(() => stopNoise, []);

  const choose = (p: Pick, link = LOFI) => {
    setError("");
    stopNoise();
    setEmbed("");
    if (p === "road" || p === "rain") playNoise(p);
    if (p === "youtube") {
      const src = youtubeEmbed(link);
      if (!src) return setError("That doesn't look like a YouTube link.");
      setEmbed(src);
    }
    setPick(p);
  };
  const own = (e: FormEvent) => { e.preventDefault(); choose("youtube", url); };

  return (
    <div className="sound">
      <button className="glass" onClick={() => setOpen(!open)} aria-expanded={open}>
        {pick === "off" ? <VolumeX size={19} /> : <Volume2 size={19} />} Sound
      </button>
      <div className="sound-box" hidden={!open}>
        <div className="picks">
          {([["off", "Quiet"], ["road", "Road hum"], ["rain", "Rain"], ["youtube", "Lofi radio"]] as [Pick, string][]).map(([id, label]) => (
            <button key={id} aria-pressed={pick === id} onClick={() => choose(id)}>{label}</button>
          ))}
        </div>
        <form onSubmit={own} className="join">
          <input aria-label="Your own YouTube link" placeholder="Paste a YouTube link" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button className="soft">Play</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {embed && <iframe src={embed} title="Music" allow="autoplay; encrypted-media" />}
      </div>
    </div>
  );
}
