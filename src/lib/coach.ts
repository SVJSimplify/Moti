/** Rules that work without any AI key. Shared by the browser and the server. */

export interface Check {
  ok: boolean;
  score: number; // 0-100
  note: string;
  by: "device" | "gemini";
}

export interface Idea {
  title: string;
  note: string;
  minutes: number;
}

const BOT_PHRASES = [
  "delve", "testament to", "tapestry", "moreover", "furthermore", "in conclusion", "synergy",
  "cutting-edge", "game-changer", "pivotal role", "it is important to note", "embark on", "robust framework",
];

export function checkOnDevice(text: string): Check {
  const clean = text.trim();
  const words = clean.toLowerCase().match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];
  const by = "device" as const;

  if (words.length < 5) {
    return { ok: false, score: 20, by, note: "That's a bit short. Name one thing that exists now and didn't before." };
  }
  if (/(.)\1{5,}/.test(clean) || new Set(words).size / words.length < 0.4) {
    return { ok: false, score: 15, by, note: "That's hard to read. Try one plain sentence about what you did." };
  }
  const botty = BOT_PHRASES.filter((p) => clean.toLowerCase().includes(p));
  if (botty.length >= 2) {
    return { ok: false, score: 25, by, note: `Words like "${botty[0]}" sound like a chatbot. Say it the way you'd tell a friend.` };
  }

  let score = 62;
  if (words.length >= 12) score += 14;
  if (words.length >= 25) score += 12;
  if (/\p{N}/u.test(clean)) score += 8;
  return {
    ok: true,
    score: Math.min(score, 96),
    by,
    note: score >= 80 ? "Clear and specific. Future you will know exactly where you stopped." : "Done. Add a number or a detail next time and it's worth more.",
  };
}

const IDEAS: { match: RegExp; ideas: Idea[] }[] = [
  {
    match: /code|app|web|program|hack|build|project/i,
    ideas: [
      { title: "Fix the bug I keep avoiding", note: "Write down the steps that cause it first.", minutes: 25 },
      { title: "Build one screen end to end", note: "Rough is fine. It has to work when you click it.", minutes: 50 },
      { title: "Write the README", note: "What it does, how to run it, one screenshot.", minutes: 15 },
    ],
  },
  {
    match: /exam|study|learn|school|college|jee|neet|class|maths?|science/i,
    ideas: [
      { title: "Solve 10 problems from one chapter", note: "Mark the ones you guessed.", minutes: 50 },
      { title: "Redo yesterday's mistakes", note: "Close the book and try them from memory.", minutes: 25 },
      { title: "Explain one topic out loud", note: "If you get stuck, that's what to read next.", minutes: 15 },
    ],
  },
  {
    match: /fit|run|gym|sport|health|body|walk/i,
    ideas: [
      { title: "Walk or run outside", note: "No phone in hand.", minutes: 25 },
      { title: "Stretch from head to toe", note: "Slow. Half a minute for each.", minutes: 15 },
      { title: "Plan this week's workouts", note: "Pick the days and write them down.", minutes: 15 },
    ],
  },
  {
    match: /music|art|draw|write|film|video|creat/i,
    ideas: [
      { title: "Make one rough version", note: "Finish it before you judge it.", minutes: 25 },
      { title: "Practise the hardest part slowly", note: "Only that part.", minutes: 25 },
      { title: "Collect five references", note: "Note what you like about each.", minutes: 15 },
    ],
  },
];

const ANY: Idea[] = [
  { title: "Do the thing I've been putting off", note: "Just the first step counts.", minutes: 25 },
  { title: "Clear my desk", note: "Everything back where it lives.", minutes: 15 },
  { title: "Plan tomorrow", note: "Three things, in order.", minutes: 15 },
];

export function ideasOnDevice(goal: string): Idea[] {
  return IDEAS.find((g) => g.match.test(goal))?.ideas ?? ANY;
}
