export interface IntegrityRating {
  score: number;
  level: "WEAK" | "MEDIUM" | "STRONG" | "ELITE";
  feedback: string;
  multiplier: number;
}

export function calculateBlueprintIntegrity(title: string, description: string): IntegrityRating {
  const tClean = title.trim();
  const dClean = description.trim();
  
  if (!tClean) {
    return {
      score: 10,
      level: "WEAK",
      feedback: "Empty title. No calibration vector defined.",
      multiplier: 0.1
    };
  }

  let score = 60; // default baseline

  // Length limits
  if (tClean.length < 8) {
    score -= 20;
  } else if (tClean.length >= 25) {
    score += 15;
  }

  if (dClean.length === 0) {
    score -= 30;
  } else if (dClean.length < 20) {
    score -= 15;
  } else if (dClean.length >= 60) {
    score += 20;
  }

  // Word counts
  const titleWords = tClean.split(/\s+/).filter(Boolean).length;
  if (titleWords <= 1) {
    score -= 15;
  } else if (titleWords >= 4) {
    score += 10;
  }

  // Spam, gibberish or filler pattern checks
  const isGibberish = 
    /(.)\1{4,}/i.test(tClean) || 
    /(.)\1{4,}/i.test(dClean) || 
    /asdasd|qwer|zxcv|test|abc|123/i.test(tClean) || 
    /asdasd|qwer|zxcv|abc|123/i.test(dClean);
  
  if (isGibberish) {
    score -= 40;
  }

  // Common XP Farm shortcut words (low specificity)
  const isLowEffortKeyword = 
    /^(todo|task|done|nothing|stuff|work|study|code|gym|exercise|read|write)$/i.test(tClean) ||
    (tClean.length <= 10 && /^(work|study|code|gym|read|write|test)$/i.test(tClean));

  if (isLowEffortKeyword) {
    score -= 25;
  }

  // Clamp score
  score = Math.max(10, Math.min(100, score));

  let level: "WEAK" | "MEDIUM" | "STRONG" | "ELITE";
  let feedback = "";
  let multiplier = 1.0;

  if (score < 40) {
    level = "WEAK";
    feedback = "XP Farming Alert: Low-effort objective. Telemetry rewards penalized (0.3x XP & RP).";
    multiplier = 0.3;
  } else if (score < 70) {
    level = "MEDIUM";
    feedback = "Broad Goal: Minimal milestones defined. Moderate reward efficiency (0.8x XP & RP).";
    multiplier = 0.8;
  } else if (score < 90) {
    level = "STRONG";
    feedback = "Vibrant Focus Blueprint: Clear, specific, and measurable targets. Standard reward efficiency (1.0x).";
    multiplier = 1.0;
  } else {
    level = "ELITE";
    feedback = "Prismatic Focus Blueprint: Pristine technical specifications. Bonus telemetry multiplier active (1.2x).";
    multiplier = 1.2;
  }

  return { score, level, feedback, multiplier };
}

export interface OfflineAuditResult {
  verified: boolean;
  rating: number;
  expMultiplier: number;
  feedback: string;
  detectedAIGeneratorActive: boolean;
  aiDetectionScore: number;
  aiReasoning: string;
}

export function checkOfflineProofValidation(proof: string, title?: string): OfflineAuditResult {
  const lowercase = proof.toLowerCase();
  const textLength = proof.trim().length;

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
      reasonList.push(`Flagged humanizer: "${phrase}"`);
    }
  }

  for (const word of aiClichés) {
    if (lowercase.includes(word)) {
      matches += 1;
      reasonList.push(`Flagged AI cliché: "${word}"`);
    }
  }

  // Check for perfect casing/formatting structure commonly associated with copy-paste from chatbots without revision
  if (proof.includes("### ") || (proof.includes("**") && proof.split("\n").length > 3)) {
    matches += 1.5;
    reasonList.push("Immersive chatbot-style markdown structure");
  }

  const aiDetectionScore = Math.min(100, Math.round((matches / 4) * 100));
  const detected = aiDetectionScore >= 45;

  let verified = true;
  let rating = 70;
  let expMultiplier = 1.0;
  let feedback = "Verified locally. Sincere detailed proof of action validated.";
  let aiReasoning = "Linguistic characteristics compile within standard organic human prose threshold.";

  if (detected) {
    verified = false;
    rating = 20;
    expMultiplier = 0.0;
    feedback = "Local audit engine flagged suspicious machine-generation markers in evidence log.";
    aiReasoning = `Evidence contains machine signatures: ${reasonList.join("; ")}`;
  } else if (textLength < 25) {
    verified = false;
    rating = 20;
    expMultiplier = 0.0;
    feedback = "Offline validation failed. Evidence logs are too brief to confirm target compliance.";
    aiReasoning = "Detail index below structural requirements (Minimum 25 characters needed).";
  } else if (textLength > 120) {
    rating = 95;
    expMultiplier = 1.25;
    feedback = "Exemplary narrative depth submitted. Local calibration approved with high indices.";
  }

  return {
    verified,
    rating,
    expMultiplier,
    feedback,
    detectedAIGeneratorActive: detected,
    aiDetectionScore,
    aiReasoning
  };
}
