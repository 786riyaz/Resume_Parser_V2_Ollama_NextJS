// FR-6/FR-7/FR-8/FR-9: builds the prompt sent to Qwen3.5 on Ollama.
// Kept in one place and data-driven (FIELD_SPECS) so new fields can be added
// later (skills, experience, notice period, expected salary — SRS section 14)
// without touching the API route or the validator's field list.

export interface FieldSpec {
  key: string;
  label: string;
  hint: string;
}

export const FIELD_SPECS: FieldSpec[] = [
  { key: "name", label: "Full Name", hint: "candidate's full name" },
  { key: "mobile", label: "Mobile", hint: "10+ digit phone number, keep as written" },
  { key: "email", label: "Email", hint: "email address" },
  { key: "tenth", label: "10th Score", hint: "10th / SSC percentage or grade" },
  { key: "twelfth", label: "12th Score", hint: "12th / HSC percentage or grade" },
  { key: "diploma", label: "Diploma", hint: "diploma course & score, if any" },
  { key: "graduation", label: "Graduation", hint: "degree name, e.g. B.Tech in Computer Science" },
  { key: "postGraduation", label: "Post Graduation", hint: "PG degree name, if any" },
  { key: "btech", label: "B.Tech Score", hint: "CGPA or percentage specific to B.Tech" },
  { key: "cgpa", label: "CGPA", hint: "overall CGPA if mentioned, on whatever scale is used" },
  { key: "percentage", label: "Percentage", hint: "overall percentage if mentioned" },
  { key: "jeeRank", label: "JEE Rank", hint: "JEE / entrance exam All India Rank" },
  { key: "jeePercentile", label: "JEE Percentile", hint: "JEE / entrance exam percentile" },
  { key: "college", label: "College", hint: "college / university name" },
  { key: "branch", label: "Branch", hint: "engineering branch / specialization" },
  { key: "graduationYear", label: "Graduation Year", hint: "year of graduation, 4-digit" },
];

const SCHEMA_EXAMPLE = `{
  "name": null,
  "mobile": null,
  "email": null,
  "tenth": null,
  "twelfth": null,
  "diploma": null,
  "graduation": null,
  "postGraduation": null,
  "btech": null,
  "cgpa": null,
  "percentage": null,
  "jeeRank": null,
  "jeePercentile": null,
  "college": null,
  "branch": null,
  "graduationYear": null,
  "comment": ""
}`;

function fieldList(): string {
  return FIELD_SPECS.map((f) => `- "${f.key}": ${f.hint}`).join("\n");
}

/**
 * Builds the extraction prompt. `strict` is used on the automatic retry
 * (Error Handling: "Invalid JSON -> Retry once with a stricter prompt").
 */
export function buildExtractionPrompt(resumeText: string, strict = false): string {
  const base = `You are a resume data extraction engine. Read the resume text below and extract ONLY the fields listed, as strict JSON.

Fields to extract:
${fieldList()}

Rules:
- If a field is not present in the resume, set it to null. NEVER invent, guess, or hallucinate a value.
- Return numbers/scores as plain strings exactly as written (e.g. "8.6 CGPA", "92%").
- "comment" is REQUIRED: write one short sentence (max 25 words) summarizing the candidate's academic profile using only the fields you found (e.g. "10th: 92%, 12th: 94%, B.Tech: 8.6 CGPA, JEE AIR: 12345 — excellent academic profile."). If almost nothing was found, say so plainly.
- Output ONLY the JSON object. No markdown, no backticks, no explanation, no preamble.

JSON shape to follow exactly:
${SCHEMA_EXAMPLE}

Resume text:
"""
${resumeText.slice(0, 6000)}
"""`;

  if (!strict) return base;

  return `${base}

STRICT MODE: Your previous response was not valid JSON or did not match the schema.
Output ONE single valid JSON object and NOTHING else — no markdown fences, no leading/trailing text, no comments. Every key listed above must be present.`;
}

export const SYSTEM_PROMPT =
  "You are a precise, conservative information extraction assistant. You only output valid JSON and never fabricate data that isn't in the source text.";
