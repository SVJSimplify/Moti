import { Check, checkOnDevice, Idea, ideasOnDevice } from "./coach";

async function post<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null; // offline, no server, or no AI key: the device rules take over
  }
}

export async function check(title: string, note: string, wrote: string): Promise<Check> {
  const quick = checkOnDevice(wrote);
  if (!quick.ok) return quick; // no need to spend an AI call on "done"
  const ai = await post<Check>("/api/check", { title, note, wrote });
  return ai && typeof ai.score === "number" ? { ...ai, by: "gemini" } : quick;
}

export async function ideas(goal: string, recent: string[]): Promise<Idea[]> {
  const ai = await post<{ ideas: Idea[] }>("/api/suggest", { goal, recent });
  return ai?.ideas?.length ? ai.ideas.slice(0, 3) : ideasOnDevice(goal);
}
