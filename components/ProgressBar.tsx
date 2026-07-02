"use client";

import { useEffect, useRef } from "react";
import type { LogEntry } from "@/lib/types";

interface ProgressBarProps {
  current: number;
  total: number;
  currentFileName?: string;
  log: LogEntry[];
}

const STATUS_STYLE: Record<LogEntry["status"], { dot: string; text: string }> = {
  queued: { dot: "bg-ink-400", text: "text-ink-400" },
  parsing: { dot: "bg-amber animate-pulse", text: "text-amber" },
  ai: { dot: "bg-signal animate-pulse", text: "text-signal" },
  done: { dot: "bg-signal", text: "text-ink-100" },
  skipped: { dot: "bg-ink-400", text: "text-ink-400" },
  error: { dot: "bg-crimson", text: "text-crimson" },
};

export default function ProgressBar({ current, total, currentFileName, log }: ProgressBarProps) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [log.length]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex items-baseline justify-between mb-2 font-mono text-xs text-ink-300">
        <span>
          PARSING RESUME {Math.min(current, total)}/{total}
        </span>
        <span className="text-signal">{pct}%</span>
      </div>

      <div className="h-2 w-full rounded-full bg-ink-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-signal-dim to-signal transition-all duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      {currentFileName && (
        <p className="mt-2 truncate font-mono text-xs text-ink-400">
          <span className="text-signal">›</span> {currentFileName}
          <span className="cursor-blink">_</span>
        </p>
      )}

      <div
        ref={logRef}
        className="console-scroll mt-5 h-56 overflow-y-auto rounded-lg border border-ink-700 bg-ink-900/80 bg-scan p-3 font-mono text-[11px] leading-relaxed shadow-console"
      >
        {log.length === 0 && <p className="text-ink-400">Waiting for first file…</p>}
        {log.map((entry) => {
          const style = STATUS_STYLE[entry.status];
          return (
            <div key={entry.id} className="row-in flex items-start gap-2 py-0.5">
              <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
              <span className="truncate text-ink-300">{entry.fileName}</span>
              <span className={`shrink-0 ${style.text}`}>{entry.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
