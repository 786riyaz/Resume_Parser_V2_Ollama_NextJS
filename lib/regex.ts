// Deterministic regex extraction used as a safety net alongside the LLM (FR-10).
// The LLM can miss or mangle contact details; regex catches the common formats
// so we can cross-check / backfill before validation.

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Matches Indian-style 10-digit numbers with optional +91 / 0 prefix, and
// generic international numbers with separators.
const PHONE_RE =
  /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}\b/g;

export function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_RE) ?? [];
  return Array.from(new Set(matches.map((m) => m.toLowerCase())));
}

export function extractPhones(text: string): string[] {
  const matches = text.match(PHONE_RE) ?? [];
  const cleaned = matches
    .map((m) => m.replace(/[^\d+]/g, ""))
    .filter((m) => {
      const digits = m.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 13;
    });
  return Array.from(new Set(cleaned));
}

/** Best-effort pick: prefer the value returned by the LLM, fall back to regex. */
export function bestEmail(llmValue: string | null, text: string): string | null {
  if (llmValue && EMAIL_RE.test(llmValue)) return llmValue.toLowerCase();
  const found = extractEmails(text);
  return found[0] ?? llmValue ?? null;
}

export function bestPhone(llmValue: string | null, text: string): string | null {
  if (llmValue) {
    const digits = llmValue.replace(/\D/g, "");
    if (digits.length >= 10) return llmValue;
  }
  const found = extractPhones(text);
  return found[0] ?? llmValue ?? null;
}
