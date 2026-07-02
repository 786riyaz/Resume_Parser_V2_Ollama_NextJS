// POST /api/upload
// FR-2/FR-3/FR-4: accepts multiple PDFs from drag&drop or browse, validates
// type/size, then runs FR-5 (pdf-parse) so the client gets plain text back
// ready to hand to /api/extract one file at a time (drives the progress bar).

import { NextRequest, NextResponse } from "next/server";
import { extractPdfText, PdfExtractionError } from "@/lib/pdf";
import { validateUploadedFile } from "@/lib/validator";
import type { UploadResultItem } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const files = formData.getAll("files").filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ error: "No files received." }, { status: 400 });
  }

  const results: UploadResultItem[] = [];

  for (const file of files) {
    const validationError = validateUploadedFile(file);
    if (validationError) {
      results.push({ fileName: file.name, fileSize: file.size, ok: false, error: validationError });
      continue;
    }

    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const { text } = await extractPdfText(buffer);
      results.push({ fileName: file.name, fileSize: file.size, ok: true, text });
    } catch (err) {
      const message =
        err instanceof PdfExtractionError
          ? err.message
          : "Unable to parse Resume.";
      results.push({ fileName: file.name, fileSize: file.size, ok: false, error: message });
    }
  }

  return NextResponse.json({ results });
}
