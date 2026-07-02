// FR-5: PDF Text Extraction. Thin wrapper around pdf-parse so the rest of the
// app never imports it directly (keeps the dependency swappable, e.g. for OCR
// fallback later — see SRS section 14).

import pdfParse from "pdf-parse";

export interface PdfExtractionResult {
  text: string;
  numPages: number;
}

export class PdfExtractionError extends Error {}

export async function extractPdfText(
  buffer: Buffer
): Promise<PdfExtractionResult> {
  try {
    const result = await pdfParse(buffer);
    const text = (result.text ?? "").trim();

    if (!text || text.length < 20) {
      throw new PdfExtractionError(
        "No extractable text found (resume may be a scanned image — OCR is not yet supported)."
      );
    }

    return { text, numPages: result.numpages ?? 1 };
  } catch (err) {
    if (err instanceof PdfExtractionError) throw err;
    throw new PdfExtractionError(
      `Unable to parse resume: ${err instanceof Error ? err.message : "unknown error"}`
    );
  }
}
