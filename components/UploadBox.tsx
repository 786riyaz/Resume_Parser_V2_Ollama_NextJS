"use client";

import { useCallback, useRef, useState } from "react";

const MAX_SIZE = 10 * 1024 * 1024;

interface UploadBoxProps {
  onExtract: (files: File[]) => void;
  disabled?: boolean;
}

interface StagedFile {
  file: File;
  error: string | null;
}

function validate(file: File): string | null {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Not a PDF";
  if (file.size > MAX_SIZE) return "Over 10 MB";
  return null;
}

export default function UploadBox({ onExtract, disabled }: UploadBoxProps) {
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const list = Array.from(incoming).map((file) => ({ file, error: validate(file) }));
    setStaged((prev) => [...prev, ...list]);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
  };

  const removeAt = (idx: number) => setStaged((prev) => prev.filter((_, i) => i !== idx));
  const clearAll = () => setStaged([]);

  const validFiles = staged.filter((s) => !s.error).map((s) => s.file);
  const errorCount = staged.length - validFiles.length;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed px-8 py-14 text-center transition-colors ${
          isDragOver
            ? "border-signal bg-signal/5"
            : "border-ink-600 bg-ink-900/40 hover:border-ink-400"
        }`}
      >
        <p className="font-display text-lg text-ink-100">Drop resumes here</p>
        <p className="mt-1 font-mono text-xs text-ink-400">PDF only · up to 10 MB each · any quantity</p>
        <p className="mt-4 text-sm text-signal underline-offset-4 hover:underline">or browse files</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {staged.length > 0 && (
        <div className="mt-4 rounded-lg border border-ink-700 bg-ink-900/60">
          <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2 font-mono text-xs text-ink-400">
            <span>
              {staged.length} file{staged.length !== 1 ? "s" : ""} staged
              {errorCount > 0 && <span className="text-crimson"> · {errorCount} rejected</span>}
            </span>
            <button onClick={clearAll} className="text-ink-400 hover:text-crimson">
              clear
            </button>
          </div>
          <ul className="console-scroll max-h-44 overflow-y-auto divide-y divide-ink-800">
            {staged.map((s, idx) => (
              <li key={idx} className="flex items-center justify-between px-4 py-2 text-sm">
                <span className={`truncate ${s.error ? "text-crimson" : "text-ink-100"}`}>
                  {s.file.name}
                </span>
                <span className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[11px] text-ink-400">
                    {(s.file.size / (1024 * 1024)).toFixed(1)} MB
                  </span>
                  {s.error && <span className="font-mono text-[11px] text-crimson">{s.error}</span>}
                  <button
                    onClick={() => removeAt(idx)}
                    className="text-ink-400 hover:text-crimson"
                    aria-label={`Remove ${s.file.name}`}
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        disabled={disabled || validFiles.length === 0}
        onClick={() => onExtract(validFiles)}
        className="mt-5 w-full rounded-lg bg-signal py-3 font-display font-medium text-ink-950 transition-opacity disabled:cursor-not-allowed disabled:opacity-30 hover:bg-signal-glow"
      >
        Extract {validFiles.length > 0 ? `(${validFiles.length})` : ""}
      </button>
    </div>
  );
}
