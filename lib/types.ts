// Shared types across the resume parsing pipeline (FR-7, FR-2..FR-16)

export type FieldValue = string | number | null;

/** Canonical candidate record extracted from a resume (FR-7). */
export interface Candidate {
  id: string;
  fileName: string;
  name: FieldValue;
  mobile: FieldValue;
  email: FieldValue;
  tenth: FieldValue; // 10th Score
  twelfth: FieldValue; // 12th Score
  diploma: FieldValue;
  graduation: FieldValue;
  postGraduation: FieldValue;
  btech: FieldValue; // B.Tech Score
  cgpa: FieldValue;
  percentage: FieldValue;
  jeeRank: FieldValue;
  jeePercentile: FieldValue;
  college: FieldValue;
  branch: FieldValue;
  graduationYear: FieldValue;
  comment: string;
  /** Set when extraction succeeded but some required fields are missing/invalid (FR-10). */
  warnings: string[];
  /** Set when this file failed entirely (unreadable PDF, AI error, etc). */
  error: string | null;
}

/** Raw shape we ask the LLM to return. Matches API design section 10. */
export interface RawExtraction {
  name: FieldValue;
  mobile: FieldValue;
  email: FieldValue;
  tenth: FieldValue;
  twelfth: FieldValue;
  diploma: FieldValue;
  graduation: FieldValue;
  postGraduation: FieldValue;
  btech: FieldValue;
  cgpa: FieldValue;
  percentage: FieldValue;
  jeeRank: FieldValue;
  jeePercentile: FieldValue;
  college: FieldValue;
  branch: FieldValue;
  graduationYear: FieldValue;
  comment: string;
}

export interface UploadResultItem {
  fileName: string;
  fileSize: number;
  ok: boolean;
  text?: string;
  error?: string;
}

export type ProcessingStage =
  | "idle"
  | "uploading"
  | "extracting"
  | "done"
  | "error";

export interface LogEntry {
  id: string;
  fileName: string;
  status: "queued" | "parsing" | "ai" | "done" | "skipped" | "error";
  message: string;
  timestamp: number;
}
