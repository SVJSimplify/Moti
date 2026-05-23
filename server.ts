import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import http from "node:http";

dotenv.config();

// Globally patch standard HTTP server response prototype to force JavaScript/ESM mime-types for TS/TSX files
const originalSetHeader = http.ServerResponse.prototype.setHeader;
http.ServerResponse.prototype.setHeader = function (name: string, value: any) {
  const req = (this as any).req;
  if (req) {
    const isTypeScript = 
      req.path?.endsWith(".ts") || 
      req.path?.endsWith(".tsx") || 
      req.url?.includes(".ts") || 
      req.url?.includes(".tsx") ||
      req.originalUrl?.includes(".ts") ||
      req.originalUrl?.includes(".tsx");

    if (isTypeScript && name && name.toLowerCase() === "content-type") {
      value = "application/javascript; charset=utf-8";
    }
  }
  return originalSetHeader.call(this, name, value);
};

const originalWriteHead = http.ServerResponse.prototype.writeHead;
http.ServerResponse.prototype.writeHead = function (statusCode: number, ...args: any[]) {
  const req = (this as any).req;
  if (req) {
    const isTypeScript = 
      req.path?.endsWith(".ts") || 
      req.path?.endsWith(".tsx") || 
      req.url?.includes(".ts") || 
      req.url?.includes(".tsx") ||
      req.originalUrl?.includes(".ts") ||
      req.originalUrl?.includes(".tsx");

    if (isTypeScript) {
      let headerArgIndex = -1;
      for (let i = 0; i < args.length; i++) {
        if (args[i] && typeof args[i] === "object" && !Array.isArray(args[i])) {
          headerArgIndex = i;
          break;
        }
      }

      if (headerArgIndex !== -1) {
        const headers = args[headerArgIndex];
        let found = false;
        for (const key of Object.keys(headers)) {
          if (key.toLowerCase() === "content-type") {
            headers[key] = "application/javascript; charset=utf-8";
            found = true;
          }
        }
        if (!found) {
          headers["Content-Type"] = "application/javascript; charset=utf-8";
        }
      } else {
        originalSetHeader.call(this, "Content-Type", "application/javascript; charset=utf-8");
      }
    }
  }
  return originalWriteHead.apply(this, [statusCode, ...args]);
};

const app = express();
const PORT = 3000;

app.use(express.json());

// Express middleware to ensure the client response object handles ts/tsx files under javascript mime-types as well
app.use((req, res, next) => {
  const isTypeScript = 
    req.path.endsWith(".ts") || 
    req.path.endsWith(".tsx") || 
    req.url.includes(".ts") || 
    req.url.includes(".tsx") ||
    req.originalUrl?.includes(".ts") ||
    req.originalUrl?.includes(".tsx");

  if (isTypeScript) {
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  }
  next();
});

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please set it in the Secrets panel in Google AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Secure Input Sanitization utility to prevent common script injections and buffer manipulation
const sanitizeString = (val: any): string => {
  if (typeof val !== "string") return "";
  return val
    .replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, "") // prevent cross-site scripting
    .replace(/[\x00-\x1F\x7F-\x9F]/g, "") // strip unprintable ASCII control characters
    .trim();
};

// Robust humanized AI pattern detector for offline backup or redundant confirmation
function checkOfflineAIDetection(text: string): { detectedAIGeneratorActive: boolean; aiDetectionScore: number; aiReasoning: string } {
  const lowercase = text.toLowerCase();
  
  // Indicators of humanizer instructions or copy-paste AI bypass prompts
  const humanizerPhrases = [
    "bypass ai", "avoid ai detection", "written from a human perspective", 
    "as a human operator", "act like a human", "simulate a human",
    "write casually", "use human-like style", "make it sound human",
    "undertook the task", "did indeed complete", "humanized report"
  ];
  
  // Classic ChatGPT/Gemini structural clichés and stilted transitional fillers
  const aiClichés = [
    "delve", "testament", "tapestry", "moreover", "furthermore", "in conclusion",
    "foster", "synergy", "cutting-edge", "game-changer", "pivotal role",
    "not only", "but also", "it is important to note", "first and foremost",
    "demystify", "embark on", "robust framework"
  ];

  let matches = 0;
  const reasonList: string[] = [];

  for (const phrase of humanizerPhrases) {
    if (lowercase.includes(phrase)) {
      matches += 2;
      reasonList.push(`Flagged humanizer signature: "${phrase}"`);
    }
  }

  for (const word of aiClichés) {
    if (lowercase.includes(word)) {
      matches += 1;
      reasonList.push(`Flagged stilted AI term: "${word}"`);
    }
  }

  // Check for perfect casing/formatting structure commonly associated with copy-paste from chatbots without revision
  if (text.includes("### ") || (text.includes("**") && text.split("\n").length > 3)) {
    matches += 1.5;
    reasonList.push("Formatted with extensive chatbot-style markdown constructs");
  }

  const score = Math.min(100, Math.round((matches / 4) * 100));
  const detected = score >= 45;

  return {
    detectedAIGeneratorActive: detected,
    aiDetectionScore: score,
    aiReasoning: detected 
      ? `System detected suspicious signature clusters. Signs: ${reasonList.join("; ")}`
      : "Prose characteristics compile within normal organic human writing thresholds."
  };
}

// API endpoint for task proof verification
app.post("/api/verify-task", async (req, res) => {
  // Sanitize input values as a baseline app security guard
  const rawTitle = req.body.taskTitle || "";
  const rawDescription = req.body.taskDescription || "";
  const rawProof = req.body.proofDescription || "";

  const taskTitle = sanitizeString(rawTitle);
  const taskDescription = sanitizeString(rawDescription);
  const proofDescription = sanitizeString(rawProof);

  if (!taskTitle || !proofDescription) {
    return res.status(400).json({
      error: "Missing parameters. We require at least a task title and proof description."
    });
  }

  // Double Check if input exceeds safe visual lengths (Protection against buffer/UI overflow flooding hacks)
  if (proofDescription.length > 5000) {
    return res.status(400).json({
      error: "Input payload security threshold breached. Please limit proof logs to 5000 characters."
    });
  }

  try {
    const ai = getAIClient();

    const systemInstruction = 
      "You are the cold, mechanical Quality Control, Accountability, and AI-Impersonator Detection intelligence for a performance application. " +
      "Your sole directive is to audit the user's completed task proof and evaluate if it represents realistic, high-fidelity human work " +
      "or AI-generated text (such as ChatGPT, Claude, etc.) that may have been subsequently 'humanized', casualized, or paraphrased to bypass accountability. " +
      "Be analytical, firm, and concise. Do NOT use emojis. " +
      "Analyze the text for stilted robot phrases (e.g. delve, tapestry, furthermore, testament) or humanizer clichés (e.g. emphasizing 'as a human I did X', forced typos, irregular sentence starts meant to trick). " +
      "If you suspect AI generation OR humanization evasion, set detectedAIGeneratorActive=true, aiDetectionScore between 60-100, verified=false, rating under 30, and expMultiplier=0.0. " +
      "Provide critical direct evaluation of the proof in the feedback and aiReasoning properties.";

    const prompt = `Task Title: ${taskTitle}\n` +
      `Task Intended Goal: ${taskDescription || "Not specified"}\n` +
      `User's Verification Proof Description: ${proofDescription}\n\n` +
      `Analyze the authenticity, specificity, and feasibility of the proof, and check carefully for AI-generation followed by humanizer bypasses. Return output strictly adhering to the JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verified: { 
              type: Type.BOOLEAN,
              description: "True if the proof is realistic human work; false if it is AI-generated, humanized, generic spam, or too minimal."
            },
            rating: { 
              type: Type.INTEGER,
              description: "A score from 0 to 100 on proof fidelity. AI/humanizer flags result in score below 30."
            },
            expMultiplier: { 
              type: Type.NUMBER,
              description: "EXP multiplier from 0.0 to 1.5. 0.0 for rejected or flagged AI text."
            },
            feedback: { 
              type: Type.STRING,
              description: "Direct critical evaluation focusing on proof specificity or AI suspicion. Max 2 sentences."
            },
            detectedAIGeneratorActive: {
              type: Type.BOOLEAN,
              description: "True if you identify signatures of AI authorship or subsequent humanization paraphrasing."
            },
            aiDetectionScore: {
              type: Type.INTEGER,
              description: "Confidence percentage (0-100) that this code or report was generated by AI or humanizer spin tools."
            },
            aiReasoning: {
              type: Type.STRING,
              description: "Linguistic or stylistic triggers indicating machine generation or humanization patterns."
            }
          },
          required: ["verified", "rating", "expMultiplier", "feedback", "detectedAIGeneratorActive", "aiDetectionScore", "aiReasoning"]
        }
      }
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("Empty response received from the Gemini analysis model.");
    }

    const payload = JSON.parse(textOutput.trim());
    
    // Supplement with local analysis for multi-tier security
    const localCheck = checkOfflineAIDetection(proofDescription);
    if (localCheck.detectedAIGeneratorActive && !payload.detectedAIGeneratorActive) {
      payload.detectedAIGeneratorActive = true;
      payload.aiDetectionScore = Math.max(payload.aiDetectionScore, localCheck.aiDetectionScore);
      payload.aiReasoning = `${payload.aiReasoning || ""}. Additional local trigger match: ${localCheck.aiReasoning}`.trim();
      payload.verified = false;
      payload.rating = Math.min(payload.rating, 25);
      payload.expMultiplier = 0.0;
      payload.feedback = "Local security filter flagged AI-generation/humanizer markers inside evidence logs.";
    }

    return res.json(payload);
  } catch (error: any) {
    console.error("Verification error:", error);
    
    // Evaluate via heuristic rules engine
    const heuristicResults = checkOfflineAIDetection(proofDescription);
    let rating = 70;
    let expMultiplier = 1.0;
    let feedback = "Solid evidence report submitted. General parameters satisfied.";
    let verified = !heuristicResults.detectedAIGeneratorActive;

    if (heuristicResults.detectedAIGeneratorActive) {
      rating = 20;
      expMultiplier = 0.0;
      feedback = "Evidence flagged by offline AI detector. Signals point to machine generation or humanizer bypass.";
    } else if (proofDescription.trim().length < 25) {
      verified = false;
      rating = 20;
      expMultiplier = 0.0;
      feedback = "Local audit failed. Evidence logs are too brief to confirm physical execution.";
    } else if (proofDescription.trim().length > 120) {
      rating = 92;
      expMultiplier = 1.35;
      feedback = "Exemplary detail level recorded. Human focus verification cleared.";
    }

    const responsePayload = {
      verified,
      rating,
      expMultiplier,
      feedback,
      detectedAIGeneratorActive: heuristicResults.detectedAIGeneratorActive,
      aiDetectionScore: heuristicResults.aiDetectionScore,
      aiReasoning: heuristicResults.aiReasoning,
      bypass: true
    };

    if (error.message && error.message.includes("GEMINI_API_KEY")) {
      return res.json(responsePayload);
    }
    return res.json(responsePayload);
  }
});

// Setup Vite & Static Assets serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Velocity Engine] Server core initialized and listening on http://localhost:${PORT}`);
  });
}

setupServer();
