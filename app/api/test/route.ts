// GET /api/test
// Lightweight health check the dashboard can ping on load to show whether
// Ollama is reachable before the user starts uploading (avoids discovering
// "Ollama Offline" only after parsing 50 resumes).

import { NextResponse } from "next/server";

export const runtime = "nodejs";

const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3.5:9b";

export async function GET() {
  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ ok: false, message: "Ollama responded with an error." });
    }
    const data = await res.json();
    const models: string[] = (data.models ?? []).map((m: { name: string }) => m.name);
    const hasModel = models.some((m) => m.startsWith(OLLAMA_MODEL.split(":")[0]));

    return NextResponse.json({
      ok: true,
      models,
      modelReady: hasModel,
      expectedModel: OLLAMA_MODEL,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      message: "Cannot connect to Ollama. Please start the Ollama service.",
    });
  }
}
