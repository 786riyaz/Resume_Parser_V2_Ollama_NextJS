"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { v4 as uuid } from "uuid";
import UploadBox from "@/components/UploadBox";
import ProgressBar from "@/components/ProgressBar";
import CandidateTable from "@/components/CandidateTable";
import Loader from "@/components/Loader";
import type { Candidate, LogEntry, ProcessingStage, UploadResultItem } from "@/lib/types";

type OllamaStatus = "checking" | "online" | "offline";

function StatusPill({ status }: { status: OllamaStatus }) {
  const map: Record<OllamaStatus, { dot: string; text: string; label: string }> = {
    checking: { dot: "bg-ink-400 animate-pulse", text: "text-ink-400", label: "checking Ollama…" },
    online: { dot: "bg-signal", text: "text-signal", label: "Ollama online" },
    offline: { dot: "bg-crimson", text: "text-crimson", label: "Ollama offline" },
  };
  const s = map[status];
  return (
    <span className={`flex items-center gap-2 font-mono text-xs ${s.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export default function Home() {
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [currentFileName, setCurrentFileName] = useState<string>();
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus>("checking");
  const [globalError, setGlobalError] = useState<string | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/test")
      .then((r) => r.json())
      .then((data) => mounted && setOllamaStatus(data.ok ? "online" : "offline"))
      .catch(() => mounted && setOllamaStatus("offline"));
    return () => {
      mounted = false;
    };
  }, []);

  const pushLog = useCallback((entry: Omit<LogEntry, "id" | "timestamp">) => {
    setLog((prev) => [...prev, { ...entry, id: uuid(), timestamp: Date.now() }]);
  }, []);

  const handleExtract = useCallback(async (files: File[]) => {
    cancelRef.current = false;
    setGlobalError(null);
    setCandidates([]);
    setLog([]);
    setCurrent(0);
    setTotal(files.length);
    setStage("uploading");

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    let uploadResults: UploadResultItem[] = [];
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      uploadResults = data.results ?? [];
    } catch {
      setGlobalError("Upload failed. Check your connection and try again.");
      setStage("error");
      return;
    }

    setStage("extracting");
    const results: Candidate[] = [];

    for (let i = 0; i < uploadResults.length; i++) {
      if (cancelRef.current) break;
      const item = uploadResults[i];
      setCurrentFileName(item.fileName);

      if (!item.ok || !item.text) {
        pushLog({ fileName: item.fileName, status: "error", message: item.error || "Unable to parse Resume." });
        results.push({
          id: uuid(),
          fileName: item.fileName,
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
          error: item.error || "Unable to parse Resume.",
        });
        setCurrent(i + 1);
        continue;
      }

      pushLog({ fileName: item.fileName, status: "ai", message: "extracting fields…" });

      try {
        const res = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: item.fileName, text: item.text }),
        });

        if (res.status === 503) {
          const data = await res.json();
          setGlobalError(data.error || "Cannot connect to Ollama. Please start the Ollama service.");
          setOllamaStatus("offline");
          pushLog({ fileName: item.fileName, status: "error", message: "Ollama offline — batch stopped." });
          break;
        }

        const data = await res.json();
        const candidate: Candidate = data.candidate;
        results.push(candidate);

        if (candidate.error) {
          pushLog({ fileName: item.fileName, status: "error", message: candidate.error });
        } else if (candidate.warnings.length > 0) {
          pushLog({ fileName: item.fileName, status: "done", message: `done · ${candidate.warnings.length} flag(s)` });
        } else {
          pushLog({ fileName: item.fileName, status: "done", message: "done" });
        }
      } catch {
        pushLog({ fileName: item.fileName, status: "error", message: "Network error — skipped." });
        results.push({
          id: uuid(),
          fileName: item.fileName,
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
          error: "Network error — skipped.",
        });
      }

      setCurrent(i + 1);
    }

    setCandidates(results);
    setStage("done");
  }, [pushLog]);

  const handleCellChange = useCallback((id: string, field: keyof Candidate, value: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value === "" ? null : value } : c))
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleExport = useCallback(async () => {
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidates }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setGlobalError(data.error || "Export failed.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Candidates.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [candidates]);

  const reset = useCallback(() => {
    setStage("idle");
    setCandidates([]);
    setLog([]);
    setCurrent(0);
    setTotal(0);
    setGlobalError(null);
  }, []);

  const successCount = candidates.filter((c) => !c.error).length;
  const skippedCount = candidates.filter((c) => c.error).length;
  const flaggedCount = candidates.filter((c) => !c.error && c.warnings.length > 0).length;

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal">local · offline · private</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-ink-100">Resume Parser</h1>
            <p className="mt-1 text-sm text-ink-400">Qwen3.5 on Ollama extracts candidate data — nothing leaves this machine.</p>
          </div>
          <StatusPill status={ollamaStatus} />
        </header>

        {globalError && (
          <div className="mb-6 rounded-lg border border-crimson/40 bg-crimson/10 px-4 py-3 text-sm text-crimson">
            {globalError}
          </div>
        )}

        {stage === "idle" && (
          <section>
            <UploadBox onExtract={handleExtract} disabled={ollamaStatus === "offline"} />
            {ollamaStatus === "offline" && (
              <p className="mt-4 text-center font-mono text-xs text-crimson">
                Start Ollama (and pull the model) before extracting.
              </p>
            )}
          </section>
        )}

        {(stage === "uploading" || stage === "extracting") && (
          <section className="flex flex-col items-center">
            {stage === "uploading" && (
              <div className="mb-6 flex items-center gap-2 text-sm text-ink-300">
                <Loader /> Uploading {total} file{total !== 1 ? "s" : ""}…
              </div>
            )}
            <ProgressBar current={current} total={total} currentFileName={currentFileName} log={log} />
          </section>
        )}

        {(stage === "done" || stage === "error") && (
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-4 font-mono text-xs">
                <span className="text-signal">{successCount} parsed</span>
                <span className="text-amber">{flaggedCount} flagged</span>
                <span className="text-crimson">{skippedCount} skipped</span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={reset}
                  className="rounded-lg border border-ink-600 px-4 py-2 text-sm text-ink-300 hover:border-ink-400"
                >
                  Parse more
                </button>
                <button
                  onClick={handleExport}
                  disabled={successCount === 0}
                  className="rounded-lg bg-signal px-4 py-2 text-sm font-medium text-ink-950 disabled:cursor-not-allowed disabled:opacity-30 hover:bg-signal-glow"
                >
                  Download Excel
                </button>
              </div>
            </div>

            <CandidateTable candidates={candidates} onChange={handleCellChange} onDelete={handleDelete} />
          </section>
        )}
      </div>
    </main>
  );
}
