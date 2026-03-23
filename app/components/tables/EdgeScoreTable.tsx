// =============================================================================
// PREDICT0 TWIN v3 — EdgeScore Table Component
// Phase 2: Dashboard
// =============================================================================
// The main viral-screenshot-style table with:
// - EdgeScore progress bars
// - Risk tier badges
// - Recommendation column
// - Collapsible advisor notes per row
// - Platform labels (Polymarket / Kalshi)
// =============================================================================

"use client";

import type { PREDICT0EdgeScoreOutput } from "@/src/lib/types";
import EdgeScoreBar from "../ui/EdgeScoreBar";
import TierBadge from "../ui/TierBadge";
import AdvisorNotes from "../ui/AdvisorNotes";

interface EdgeScoreTableProps {
  scores: PREDICT0EdgeScoreOutput[];
}

const RECOMMENDATION_COLORS: Record<string, string> = {
  "AGGRESSIVE BUY": "text-blue-400 font-bold",
  BUY: "text-green-400 font-semibold",
  "MODERATE BUY": "text-yellow-400",
  "SMALL BUY": "text-orange-400",
  "WATCH ONLY": "text-slate-400 italic",
  AVOID: "text-red-400 font-bold",
};

const PLATFORM_BADGE: Record<string, { bg: string; text: string }> = {
  polymarket: { bg: "bg-purple-500/20", text: "text-purple-400" },
  kalshi: { bg: "bg-cyan-500/20", text: "text-cyan-400" },
};

export default function EdgeScoreTable({ scores }: EdgeScoreTableProps) {
  // Sort by EdgeScore descending
  const sorted = [...scores].sort((a, b) => b.edgeScore - a.edgeScore);

  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-predict-border flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <span className="text-predict-accent">⚡</span>
          EdgeScore Rankings
        </h2>
        <span className="text-xs text-slate-500 font-mono">
          {sorted.length} markets analyzed
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-predict-border text-xs text-slate-400 uppercase tracking-wider">
              <th className="px-6 py-3 text-left">#</th>
              <th className="px-6 py-3 text-left">Market</th>
              <th className="px-6 py-3 text-left">Platform</th>
              <th className="px-6 py-3 text-left min-w-[180px]">EdgeScore</th>
              <th className="px-6 py-3 text-left">Tier</th>
              <th className="px-6 py-3 text-left">Side</th>
              <th className="px-6 py-3 text-left">Recommendation</th>
              <th className="px-6 py-3 text-right">Size</th>
              <th className="px-6 py-3 text-left">Confidence</th>
              <th className="px-6 py-3 text-left min-w-[200px]">Advisor Notes</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((score, index) => {
              const platform = PLATFORM_BADGE[score.platform];
              const recColor =
                RECOMMENDATION_COLORS[score.actionBias.recommendation] ?? "text-slate-400";

              return (
                <tr
                  key={score.marketId}
                  className="border-b border-predict-border/50 table-row-hover"
                >
                  {/* Rank */}
                  <td className="px-6 py-4 text-sm font-mono text-slate-500">
                    {index + 1}
                  </td>

                  {/* Market Question */}
                  <td className="px-6 py-4 max-w-[280px]">
                    <p className="text-sm font-medium text-slate-200 truncate">
                      {score.marketQuestion}
                    </p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      {score.marketId.slice(0, 12)}...
                    </p>
                  </td>

                  {/* Platform */}
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${platform?.bg} ${platform?.text}`}
                    >
                      {score.platform === "polymarket" ? "Polymarket" : "Kalshi"}
                    </span>
                  </td>

                  {/* EdgeScore with progress bar */}
                  <td className="px-6 py-4">
                    <EdgeScoreBar score={score.edgeScore} />
                  </td>

                  {/* Risk Tier Badge */}
                  <td className="px-6 py-4">
                    <TierBadge tier={score.riskTier} />
                  </td>

                  {/* Action Side */}
                  <td className="px-6 py-4">
                    <span
                      className={`font-mono text-sm font-bold ${
                        score.actionPlan.side === "YES"
                          ? "text-green-400"
                          : score.actionPlan.side === "NO"
                            ? "text-red-400"
                            : "text-slate-500"
                      }`}
                    >
                      {score.actionPlan.side}
                    </span>
                  </td>

                  {/* Recommendation */}
                  <td className="px-6 py-4">
                    <span className={`text-sm ${recColor}`}>
                      {score.actionBias.recommendation}
                    </span>
                  </td>

                  {/* Position Size */}
                  <td className="px-6 py-4 text-right">
                    <span className="text-sm font-mono text-slate-300">
                      ${score.actionPlan.sizeUsd.toFixed(0)}
                    </span>
                    <br />
                    <span className="text-xs text-slate-500">
                      {(score.actionPlan.sizePct * 100).toFixed(1)}%
                    </span>
                  </td>

                  {/* Confidence */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-predict-border rounded-full overflow-hidden">
                        <div
                          className="h-full bg-predict-accent rounded-full"
                          style={{ width: `${score.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-400">
                        {(score.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </td>

                  {/* Advisor Notes (collapsible) */}
                  <td className="px-6 py-4">
                    <AdvisorNotes
                      notes={score.advisorNotes}
                      redFlagNotes={score.redFlagNotes}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-6 py-3 border-t border-predict-border flex items-center justify-between text-xs text-slate-500">
        <span>Updated: {new Date().toLocaleTimeString()}</span>
        <span className="font-mono">PAPER MODE — No real trades</span>
      </div>
    </div>
  );
}
