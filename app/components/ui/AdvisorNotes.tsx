// =============================================================================
// PREDICT0 TWIN v3 — Collapsible Advisor Notes Component
// Phase 2: Dashboard
// =============================================================================
// Zer0-style advisor notes with severity indicators. Collapsible per market.
// =============================================================================

"use client";

import { useState } from "react";
import type { Zer0AdvisorNote } from "@/src/lib/types";

interface AdvisorNotesProps {
  notes: Zer0AdvisorNote[];
  redFlagNotes: string[];
}

const SEVERITY_STYLES = {
  INFO: {
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    text: "text-blue-400",
    icon: "ℹ️",
  },
  WARNING: {
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    text: "text-yellow-400",
    icon: "⚠️",
  },
  CRITICAL: {
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    text: "text-red-400",
    icon: "🚨",
  },
};

export default function AdvisorNotes({
  notes,
  redFlagNotes,
}: AdvisorNotesProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const totalIssues = notes.length + redFlagNotes.length;
  const criticalCount =
    notes.filter((n) => n.severity === "CRITICAL").length + redFlagNotes.length;

  if (totalIssues === 0) {
    return (
      <span className="text-xs text-slate-500 italic">No advisor notes</span>
    );
  }

  return (
    <div className="w-full">
      {/* Collapse toggle */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-xs hover:text-slate-200 transition-colors w-full"
      >
        <span
          className={`transform transition-transform ${isExpanded ? "rotate-90" : ""}`}
        >
          ▶
        </span>
        <span className="text-slate-400">
          {totalIssues} note{totalIssues !== 1 ? "s" : ""}
        </span>
        {criticalCount > 0 && (
          <span className="text-red-400 font-bold">
            ({criticalCount} critical)
          </span>
        )}
      </button>

      {/* Expanded notes */}
      {isExpanded && (
        <div className="mt-2 space-y-1.5">
          {/* Red flag notes (always critical) */}
          {redFlagNotes.map((note, i) => (
            <div
              key={`rf-${i}`}
              className={`flex items-start gap-2 px-3 py-2 rounded-lg text-xs border ${SEVERITY_STYLES.CRITICAL.bg} ${SEVERITY_STYLES.CRITICAL.border}`}
            >
              <span className="mt-0.5">{SEVERITY_STYLES.CRITICAL.icon}</span>
              <span className={SEVERITY_STYLES.CRITICAL.text}>{note}</span>
            </div>
          ))}

          {/* Advisor notes */}
          {notes.map((note, i) => {
            const style = SEVERITY_STYLES[note.severity];
            return (
              <div
                key={`an-${i}`}
                className={`flex items-start gap-2 px-3 py-2 rounded-lg text-xs border ${style.bg} ${style.border}`}
              >
                <span className="mt-0.5">{style.icon}</span>
                <div>
                  <span className={style.text}>{note.message}</span>
                  <span className="text-slate-500 ml-2 font-mono text-[10px]">
                    [{note.trigger}]
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
