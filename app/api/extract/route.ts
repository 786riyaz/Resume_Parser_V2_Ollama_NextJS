// POST /api/extract
// FR-6/FR-7/FR-8/FR-9: sends resume text to Ollama/Qwen3.5, validates the
// result, and returns a fully-formed Candidate row for the table.
// Section 12 error handling: distinguishes "Ollama is offline" (stop the
// whole batch, 503) from "this one resume failed" (200 with error set, skip & continue).

import { NextRequest, NextResponse } from "next/server";
import { extractWithOllama, OllamaOfflineError, OllamaExtractionError } from "@/lib/ollama";
import { buildCandidate, buildErrorCandidate } from "@/lib/validator";

export const runtime = "nodejs";
export const maxDuration = 600; // generous ceiling for slow local models + one retry

interface ExtractBody {
  fileName: string;
  text: string;
}

export async function POST(req: NextRequest) {
  let body: ExtractBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { fileName, text } = body;
  if (!fileName || !text) {
    return NextResponse.json({ error: "fileName and text are required." }, { status: 400 });
  }

  try {
    const raw = await extractWithOllama(text);
    const candidate = buildCandidate(fileName, text, raw);
    return NextResponse.json({ candidate });
  } catch (err) {
    if (err instanceof OllamaOfflineError) {
      // Global, blocking condition — frontend should halt the batch.
      return NextResponse.json({ error: err.message, offline: true }, { status: 503 });
    }
    const message =
      err instanceof OllamaExtractionError
        ? err.message
        : "AI extraction failed for this resume.";
    // Per-file failure — skip and continue (Section 6 Reliability).
    const candidate = buildErrorCandidate(fileName, message);
    return NextResponse.json({ candidate });
  }
}
