import { GoogleGenAI } from "@google/genai";

export const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\x00-\x1F\x7F]/g, " ").trim().slice(0, max) : "";

/** Returns null when there's no key, so the app falls back to its own rules. */
export async function askGemini(system: string, prompt: string, schema: object): Promise<any | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "api_key_placeholder") return null;
  const ai = new GoogleGenAI({ apiKey });
  const res = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: { systemInstruction: system, responseMimeType: "application/json", responseSchema: schema as any },
  });
  return res.text ? JSON.parse(res.text) : null;
}
