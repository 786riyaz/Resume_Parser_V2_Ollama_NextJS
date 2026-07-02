# Resume Parser — Local AI Extraction

Offline AI resume parser built with Next.js 15 + TypeScript. Extracts candidate
details from PDF resumes using a locally hosted LLM (Qwen3.5 via Ollama) and
exports the results to a formatted Excel file. Nothing is uploaded anywhere —
all processing happens on your machine.

## 1. Prerequisites

- Node.js 18.18+ (Node 20+ recommended)
- [Ollama](https://ollama.com) installed and running locally

## 2. Pull the model

```bash
ollama pull qwen3.5:9b
ollama serve   # if it isn't already running as a background service
```

> Don't have `qwen3.5:9b` available? Any chat-capable Ollama model works —
> just point `OLLAMA_MODEL` (see below) at it. Smaller models will be faster
> but less accurate; bigger models are slower but extract more reliably.

## 3. Install & run

```bash
npm install
cp .env.example .env.local   # adjust OLLAMA_HOST / OLLAMA_MODEL if needed
npm run dev
```

Open http://localhost:3000. The status pill in the header confirms whether
Ollama is reachable before you start uploading.

## 4. Using it

1. **Dashboard** — drag & drop PDF resumes (or browse), then click **Extract**.
2. **Processing** — a live console-style log shows each file being parsed and
   sent through the model, with an overall progress bar.
3. **Results** — an editable table of extracted candidates. Click any cell to
   edit it, delete rows you don't need, then **Download Excel** to get a
   formatted `Candidates.xlsx` (bold header, frozen top row, filters,
   alternating row colors, auto-sized columns).

Resumes that fail to parse (corrupt/scanned PDFs) or fail AI extraction are
marked **SKIPPED** and excluded from the export automatically — the rest of
the batch keeps going.

## 5. Project layout

```
resume-parser/
  app/
    api/
      upload/route.ts    # FR-2..FR-5: validate + extract PDF text
      extract/route.ts   # FR-6..FR-9: Ollama call + JSON validation
      export/route.ts    # FR-14..FR-16: build & stream Candidates.xlsx
      test/route.ts      # health check for the Ollama connection
    layout.tsx
    page.tsx             # Dashboard / Processing / Results screens
    globals.css
  components/
    UploadBox.tsx
    ProgressBar.tsx
    CandidateTable.tsx
    Loader.tsx
  lib/
    pdf.ts               # pdf-parse wrapper
    ollama.ts            # Ollama client, JSON coercion, retry-once logic
    excel.ts              # ExcelJS workbook builder
    regex.ts             # email/phone fallback extraction
    validator.ts         # Zod schema + Candidate assembly + warnings
    prompt.ts            # configurable extraction prompt (add fields here)
    types.ts
```

## 6. Adding a new field later

Section 14 of the SRS calls out wanting to add fields (skills, experience,
notice period, expected salary, etc.) without restructuring the app. To do
that:

1. Add the field to `FIELD_SPECS` in `lib/prompt.ts`.
2. Add the matching key to `RawExtraction` / `Candidate` in `lib/types.ts`.
3. Add it to `rawExtractionSchema` in `lib/validator.ts` and to the mapping
   in `buildCandidate`.
4. Add a column in `COLUMNS` in `lib/excel.ts` if it should appear in the
   Excel export, and/or to `VISIBLE_COLUMNS` in `components/CandidateTable.tsx`
   for the on-screen table.

## 8. Troubleshooting: "Ollama request timed out" on every file

If the timeout fires at almost exactly the same elapsed time on every single
file regardless of resume length, that's a strong sign the model is spending
its time on something other than the actual extraction.

1. **Check if it's a reasoning model.** `qwen3.5:9b` and the rest of the
   Qwen3 family default to "thinking mode" — before answering, they generate
   a long internal reasoning trace (often thousands of tokens) wrapped in
   `<think>...</think>`, even for simple tasks. That alone can turn a
   5-second extraction into a multi-minute one. This app sets `OLLAMA_THINK=false`
   by default to skip it — confirm it's actually set in your `.env.local`
   (the `.env.example` default is `false`, but `.env.local` overrides it).

2. **Watch the terminal running `npm run dev`.** Every Ollama call now logs
   its elapsed time, e.g.:
   ```
   [ollama] extract (1st pass) responded in 4231ms
   ```
   If you ever see `(+2400 thinking chars — set OLLAMA_THINK=false to skip this)`
   appended, thinking mode is still active server-side for that model/version
   — some older Ollama builds ignore the `think` flag for certain model tags.
   In that case, try prefixing the resume text with `/no_think` (Qwen's own
   in-prompt switch) or pull a non-reasoning model instead.

3. **Confirm Ollama's own raw speed**, outside the app, with thinking off:
   ```bash
   ollama run qwen3.5:9b "/no_think Say hello in one word."
   ```
   If that's still very slow, it's hardware/model size, not this app — try
   a smaller model from what you already have pulled (e.g. `qwen2.5:latest`
   or `deepseek-coder:latest` are much smaller and faster) by setting
   `OLLAMA_MODEL` in `.env.local`.

4. **Raise the timeout further** if needed, in `.env.local`:
   ```
   OLLAMA_TIMEOUT_MS=600000
   ```

5. **Try disabling forced JSON-grammar decoding** as a secondary lever:
   ```
   OLLAMA_FORCE_JSON=false
   ```

6. Restart `ollama serve` if `ollama ps` shows the model isn't actually
   loaded — a cold model load is counted inside the same timeout window.

## 9. Notes on scope vs. the SRS

This build covers all of section 5 (FR-1 through FR-16) for the "Included"
scope in section 3. A few notes on implementation choices:

- **FR-2 batch size** — there's no hard cap on file count; very large batches
  (hundreds+) are processed sequentially against the local model, so total
  time scales with batch size and model speed on your hardware.
- **Section 14 "production-ready" suggestions** (OCR for scanned PDFs,
  per-field confidence scores, a parallel processing queue, persistent
  session history) are intentionally left out of this v1 — they're flagged in
  the SRS as enhancements beyond the core spec, not core requirements. The
  prompt/validator/excel layers are split out specifically so they can be
  extended later without a rewrite.
- Sequential (not parallel) extraction was chosen deliberately for v1: a
  single local Ollama instance serializes requests on one GPU/CPU anyway, so
  concurrency would mostly add complexity without a real throughput gain
  until you're ready to build the queue mentioned above.
