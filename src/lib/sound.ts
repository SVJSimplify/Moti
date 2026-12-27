let ctx: AudioContext | null = null;
let noise: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

function audio(): AudioContext {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function chime(notes: number[]) {
  try {
    const a = audio();
    notes.forEach((hz, i) => {
      const osc = a.createOscillator();
      const gain = a.createGain();
      const t = a.currentTime + i * 0.14;
      osc.type = "sine";
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(gain).connect(a.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  } catch { /* sound is a bonus */ }
}
export const chimeCheck = () => chime([660, 880]);
export const chimeDone = () => chime([523, 659, 784, 1047]);

export function stopNoise() {
  noise?.src.stop();
  noise = null;
}
export function playNoise(kind: "road" | "rain") {
  stopNoise();
  const a = audio();
  const buf = a.createBuffer(1, a.sampleRate * 4, a.sampleRate);
  const out = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    out[i] = kind === "road" ? last * 3.2 : white * 0.16;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = a.createBiquadFilter();
  filter.type = kind === "road" ? "lowpass" : "bandpass";
  filter.frequency.value = kind === "road" ? 420 : 2600;
  filter.Q.value = 0.4;
  const gain = a.createGain();
  gain.gain.setValueAtTime(0, a.currentTime);
  gain.gain.linearRampToValueAtTime(0.5, a.currentTime + 1.2);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start();
  noise = { src, gain };
}

export function youtubeEmbed(url: string): string | null {
  const list = url.match(/[?&]list=([\w-]+)/)?.[1];
  const id = url.match(/(?:v=|youtu\.be\/|live\/|embed\/|shorts\/)([\w-]{11})/)?.[1];
  if (id) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1`;
  return null;
}
