// FR-6: AI Extraction via local Ollama + Qwen3.5:9B.
// Section 12 Error Handling: "Ollama Offline -> show message", "Invalid JSON -> retry once with stricter prompt".

import { buildExtractionPrompt, SYSTEM_PROMPT } from "./prompt";
import type { RawExtraction } from "./types";

const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3.5:9b";

// A 9B model generating long, JSON-grammar-constrained output on a CPU or a
// modest GPU can take a while per resume — this is per-call (not a shared
// budget across the retry), so a slow-but-successful first call never eats
// into the retry's allowance.
const TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 300_000);

// format:"json" forces grammar-constrained decoding. It improves schema
// compliance but on some Ollama/model/hardware combinations it measurably
// slows generation. Set OLLAMA_FORCE_JSON=false to fall back to prompt-only
// JSON (we still parse + retry-once on malformed output either way).
const FORCE_JSON = (process.env.OLLAMA_FORCE_JSON ?? "true").toLowerCase() !== "false";

// Qwen3-family models (which "qwen3.5" belongs to) default to "thinking
// mode": before answering, they emit a long internal reasoning trace
// (sometimes thousands of tokens) wrapped in <think>...</think>. For a
// short structured-extraction task that reasoning is pure overhead and is
// almost always the actual cause of multi-minute "timeouts" on this kind of
// model — the JSON answer itself is short. Ollama exposes `think: false` to
// skip it entirely. Set OLLAMA_THINK=true if you're using a reasoning model
// on purpose and want the trace (we still strip <think> blocks either way
// before parsing, as a safety net for models/templates that ignore the flag).
const THINK = (process.env.OLLAMA_THINK ?? "false").toLowerCase() === "true";

// Hard ceiling on generated tokens so a model that ignores instructions
// can't ramble indefinitely, plus enough context for resume text + prompt.
const NUM_PREDICT = Number(process.env.OLLAMA_NUM_PREDICT || 800);
const NUM_CTX = Number(process.env.OLLAMA_NUM_CTX || 8192);

export class OllamaOfflineError extends Error {
  constructor() {
    super("Cannot connect to Ollama. Please start the Ollama service.");
    this.name = "OllamaOfflineError";
  }
}

export class OllamaExtractionError extends Error {}

interface OllamaChatResponse {
  message?: { content?: string; thinking?: string };
}

async function callOllama(prompt: string, label: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const startedAt = Date.now();

  let res: Response;
  try {
    res = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        think: THINK,
        ...(FORCE_JSON ? { format: "json" } : {}),
        options: { temperature: 0.1, num_predict: NUM_PREDICT, num_ctx: NUM_CTX },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
    });
  } catch (err) {
    const elapsed = Date.now() - startedAt;
    if (err instanceof Error && err.name === "AbortError") {
      console.error(`[ollama] ${label} timed out after ${elapsed}ms (limit ${TIMEOUT_MS}ms)`);
      throw new OllamaExtractionError(
        `Ollama request timed out after ${Math.round(TIMEOUT_MS / 1000)}s. If this is a reasoning model (Qwen3, DeepSeek-R1, etc.), confirm OLLAMA_THINK=false is set — thinking mode is the most common cause. Otherwise try a smaller model or raise OLLAMA_TIMEOUT_MS.`
      );
    }
    console.error(`[ollama] ${label} connection error after ${elapsed}ms:`, err);
    throw new OllamaOfflineError();
  } finally {
    clearTimeout(timer);
  }

  const elapsed = Date.now() - startedAt;
  const data = (await res.json()) as OllamaChatResponse;
  const thinkingLen = data.message?.thinking?.length ?? 0;
  console.log(
    `[ollama] ${label} responded in ${elapsed}ms${thinkingLen ? ` (+${thinkingLen} thinking chars — set OLLAMA_THINK=false to skip this)` : ""}`
  );

  if (!res.ok) {
    if (res.status === 404) {
      throw new OllamaExtractionError(
        `Model "${OLLAMA_MODEL}" not found. Run: ollama pull ${OLLAMA_MODEL}`
      );
    }
    throw new OllamaExtractionError(`Ollama returned HTTP ${res.status}.`);
  }

  const content = data.message?.content;
  if (!content) throw new OllamaExtractionError("Ollama returned an empty response.");
  return content;
}

/** Strips <think> blocks and markdown fences, then grabs the first balanced {...} block. */
function coerceJson(raw: string): unknown {
  let cleaned = raw.trim();
  // Safety net: some model templates inline reasoning as <think>...</think>
  // in the content itself even when think:false is requested.
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new SyntaxError("No JSON object found in model output.");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function normalize(obj: Record<string, unknown>): RawExtraction {
  const get = (k: string): string | number | null => {
    const v = obj[k];
    if (v === undefined || v === null) return null;
    if (typeof v === "string") return v.trim() === "" ? null : v.trim();
    if (typeof v === "number") return v;
    return null;
  };

  return {
    name: get("name"),
    mobile: get("mobile"),
    email: get("email"),
    tenth: get("tenth"),
    twelfth: get("twelfth"),
    diploma: get("diploma"),
    graduation: get("graduation"),
    postGraduation: get("postGraduation"),
    btech: get("btech"),
    cgpa: get("cgpa"),
    percentage: get("percentage"),
    jeeRank: get("jeeRank"),
    jeePercentile: get("jeePercentile"),
    college: get("college"),
    branch: get("branch"),
    graduationYear: get("graduationYear"),
    comment: typeof obj.comment === "string" && obj.comment.trim() ? obj.comment.trim() : "",
  };
}

/**
 * Extracts structured candidate fields from resume text using the local LLM.
 * Retries exactly once with a stricter prompt if the first response isn't valid JSON.
 * Each call (initial + retry) gets its own full timeout budget.
 */
export async function extractWithOllama(resumeText: string): Promise<RawExtraction> {
  const firstPrompt = buildExtractionPrompt(resumeText, false);
  const firstRaw = await callOllama(firstPrompt, "extract (1st pass)");

  try {
    const parsed = coerceJson(firstRaw);
    return normalize(parsed as Record<string, unknown>);
  } catch {
    // Invalid JSON -> retry once with a stricter prompt (Section 12).
    const strictPrompt = buildExtractionPrompt(resumeText, true);
    const secondRaw = await callOllama(strictPrompt, "extract (retry, strict)");
    const parsed = coerceJson(secondRaw);
    return normalize(parsed as Record<string, unknown>);
  }
}

