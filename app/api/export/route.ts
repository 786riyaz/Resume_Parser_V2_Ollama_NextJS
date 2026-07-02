// POST /api/export
// FR-14/FR-15/FR-16: turns the (possibly edited) candidate list into a
// formatted Candidates.xlsx and streams it back for download.

import { NextRequest, NextResponse } from "next/server";
import { buildCandidatesWorkbook } from "@/lib/excel";
import type { Candidate } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { candidates?: Candidate[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const candidates = (body.candidates ?? []).filter((c) => !c.error);
  if (candidates.length === 0) {
    return NextResponse.json({ error: "No candidates to export." }, { status: 400 });
  }

  const buffer = await buildCandidatesWorkbook(candidates);
  const responseBody = new Uint8Array(buffer);

  return new NextResponse(responseBody, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Candidates.xlsx"',
      "Content-Length": String(buffer.length),
    },
  });
}
