"use client";

import { useState } from "react";
import type { Candidate } from "@/lib/types";

interface CandidateTableProps {
  candidates: Candidate[];
  onChange: (id: string, field: keyof Candidate, value: string) => void;
  onDelete: (id: string) => void;
}

const VISIBLE_COLUMNS: { key: keyof Candidate; label: string; width: string }[] = [
  { key: "name", label: "Name", width: "min-w-[10rem]" },
  { key: "mobile", label: "Mobile", width: "min-w-[8rem]" },
  { key: "email", label: "Email", width: "min-w-[12rem]" },
  { key: "college", label: "College", width: "min-w-[12rem]" },
  { key: "btech", label: "B.Tech", width: "min-w-[7rem]" },
  { key: "jeeRank", label: "JEE Rank", width: "min-w-[6rem]" },
  { key: "comment", label: "Comment", width: "min-w-[18rem]" },
];

function EditableCell({
  value,
  onCommit,
}: {
  value: string | number | null;
  onCommit: (next: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value === null ? "" : String(value));

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false);
          onCommit(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setDraft(value === null ? "" : String(value));
            setEditing(false);
          }
        }}
        className="w-full rounded border border-signal/60 bg-ink-800 px-2 py-1 text-sm text-ink-100 outline-none"
      />
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className={`block w-full truncate rounded px-2 py-1 text-left text-sm hover:bg-ink-800 ${
        value === null || value === "" ? "italic text-ink-400" : "text-ink-100"
      }`}
      title="Click to edit"
    >
      {value === null || value === "" ? "—" : String(value)}
    </button>
  );
}

export default function CandidateTable({ candidates, onChange, onDelete }: CandidateTableProps) {
  return (
    <div className="console-scroll overflow-x-auto rounded-lg border border-ink-700">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-ink-800 font-mono text-[11px] uppercase tracking-wide text-ink-300">
            <th className="sticky left-0 bg-ink-800 px-3 py-2 text-left">#</th>
            {VISIBLE_COLUMNS.map((col) => (
              <th key={col.key} className={`px-3 py-2 text-left ${col.width}`}>
                {col.label}
              </th>
            ))}
            <th className="px-3 py-2 text-left">Flags</th>
            <th className="px-3 py-2 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-800">
          {candidates.map((c, idx) => {
            const isError = !!c.error;
            return (
              <tr
                key={c.id}
                className={`row-in ${isError ? "bg-crimson/5" : idx % 2 === 1 ? "bg-ink-900/40" : ""}`}
              >
                <td className="sticky left-0 bg-inherit px-3 py-1 font-mono text-xs text-ink-400">
                  {idx + 1}
                </td>
                {VISIBLE_COLUMNS.map((col) => (
                  <td key={col.key} className="px-1 py-1">
                    {isError ? (
                      <span className="px-2 text-xs text-ink-400">—</span>
                    ) : (
                      <EditableCell
                        value={c[col.key] as string | number | null}
                        onCommit={(next) => onChange(c.id, col.key, next)}
                      />
                    )}
                  </td>
                ))}
                <td className="px-3 py-1">
                  {isError ? (
                    <span className="rounded bg-crimson/15 px-2 py-0.5 font-mono text-[10px] text-crimson">
                      SKIPPED
                    </span>
                  ) : c.warnings.length > 0 ? (
                    <span
                      title={c.warnings.join("\n")}
                      className="cursor-help rounded bg-amber/15 px-2 py-0.5 font-mono text-[10px] text-amber"
                    >
                      {c.warnings.length} flag{c.warnings.length > 1 ? "s" : ""}
                    </span>
                  ) : (
                    <span className="rounded bg-signal/15 px-2 py-0.5 font-mono text-[10px] text-signal">
                      OK
                    </span>
                  )}
                </td>
                <td className="px-3 py-1 text-right">
                  <button
                    onClick={() => onDelete(c.id)}
                    className="font-mono text-xs text-ink-400 hover:text-crimson"
                  >
                    delete
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
