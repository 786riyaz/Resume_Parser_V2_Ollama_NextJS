// FR-9: missing info -> null, never hallucinate.
// FR-10: validate email / phone / JSON / missing required fields.

import { z } from "zod";
import { v4 as uuid } from "uuid";
import type { Candidate, RawExtraction } from "./types";
import { bestEmail, bestPhone } from "./regex";

const nullableString = z.union([z.string(), z.number(), z.null()]).optional();

export const rawExtractionSchema = z.object({
  name: nullableString,
  mobile: nullableString,
  email: nullableString,
  tenth: nullableString,
  twelfth: nullableString,
  diploma: nullableString,
  graduation: nullableString,
  postGraduation: nullableString,
  btech: nullableString,
  cgpa: nullableString,
  percentage: nullableString,
  jeeRank: nullableString,
  jeePercentile: nullableString,
  college: nullableString,
  branch: nullableString,
  graduationYear: nullableString,
  comment: z.string().default(""),
});

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function isValidEmail(v: string | null): boolean {
  return !!v && EMAIL_RE.test(v);
}

function isValidPhone(v: string | null): boolean {
  if (!v) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

/**
 * Cross-checks the LLM output against regex-found contact details, fills in
 * required-but-missing fields where possible, and collects warnings for
 * anything that still looks wrong so HR can spot it in the table (FR-10/FR-12).
 */
export function buildCandidate(
  fileName: string,
  resumeText: string,
  rawInput: unknown
): Candidate {
  const parseResult = rawExtractionSchema.safeParse(rawInput);
  const raw: RawExtraction = parseResult.success
    ? (parseResult.data as RawExtraction)
    : {
        name: null,
        mobile: null,
        email: null,
        tenth: null,
        twelfth: null,
        diploma: null,
        graduation: null,
        postGraduation: null,
        btech: null,
        cgpa: null,
        percentage: null,
        jeeRank: null,
        jeePercentile: null,
        college: null,
        branch: null,
        graduationYear: null,
        comment: "",
      };

  const warnings: string[] = [];
  if (!parseResult.success) {
    warnings.push("AI response did not match the expected schema; some fields may be empty.");
  }

  const email = bestEmail(
    typeof raw.email === "string" ? raw.email : null,
    resumeText
  );
  const mobile = bestPhone(
    typeof raw.mobile === "string" ? raw.mobile : null,
    resumeText
  );

  if (!raw.name) warnings.push("Name not found — required field is missing.");
  if (!isValidEmail(email)) warnings.push("Email missing or invalid — required field.");
  if (!isValidPhone(mobile)) warnings.push("Mobile missing or invalid — required field.");
  if (!raw.comment) warnings.push("AI comment was empty.");

  return {
    id: uuid(),
    fileName,
    name: raw.name ?? null,
    mobile: mobile ?? raw.mobile ?? null,
    email: email ?? raw.email ?? null,
    tenth: raw.tenth ?? null,
    twelfth: raw.twelfth ?? null,
    diploma: raw.diploma ?? null,
    graduation: raw.graduation ?? null,
    postGraduation: raw.postGraduation ?? null,
    btech: raw.btech ?? null,
    cgpa: raw.cgpa ?? null,
    percentage: raw.percentage ?? null,
    jeeRank: raw.jeeRank ?? null,
    jeePercentile: raw.jeePercentile ?? null,
    college: raw.college ?? null,
    branch: raw.branch ?? null,
    graduationYear: raw.graduationYear ?? null,
    comment: raw.comment || "No academic details could be extracted from this resume.",
    warnings,
    error: null,
  };
}

export function buildErrorCandidate(fileName: string, errorMessage: string): Candidate {
  return {
    id: uuid(),
    fileName,
    name: null,
    mobile: null,
    email: null,
    tenth: null,
    twelfth: null,
    diploma: null,
    graduation: null,
    postGraduation: null,
    btech: null,
    cgpa: null,
    percentage: null,
    jeeRank: null,
    jeePercentile: null,
    college: null,
    branch: null,
    graduationYear: null,
    comment: "",
    warnings: [],
    error: errorMessage,
  };
}

const ALLOWED_TYPE = "application/pdf";
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // FR-4: 10 MB per resume

export function validateUploadedFile(file: { type: string; size: number; name: string }): string | null {
  if (file.type !== ALLOWED_TYPE && !file.name.toLowerCase().endsWith(".pdf")) {
    return "Only PDF files are accepted.";
  }
  if (file.size > MAX_SIZE_BYTES) {
    return "File exceeds the 10 MB limit.";
  }
  return null;
}
