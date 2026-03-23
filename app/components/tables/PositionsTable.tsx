// =============================================================================
// PREDICT0 TWIN v3 — Positions Table Component
// Phase 2: Dashboard
// =============================================================================
// Shows open paper-trade positions with PnL, model name, and status.
// =============================================================================

"use client";

import type { PaperTrade } from "@/src/lib/types";

interface PositionsTableProps {
  trades: PaperTrade[];
}

export default function PositionsTable({ trades }: PositionsTableProps) {
  const open = trades.filter((t) => t.status === "open");
  const closed = trades.filter((t) => t.status !== "open");

  return (
    <div className="glass-card overflow-hidden">
      <div className="px-6 py-4 border-b border-predict-border flex items-center justify-between">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <span className="text-green-400">📊</span>
          Paper Positions
        </h2>
        <div className="flex gap-4 text-xs text-slate-400">
          <span>Open: <span className="text-green-400 font-bold">{open.length}</span></span>
          <span>Closed: <span className="text-slate-300 font-bold">{closed.length}</span></span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-predict-border text-xs text-slate-400 uppercase tracking-wider">
              <th className="px-6 py-3 text-left">Market</th>
              <th className="px-6 py-3 text-left">Side</th>
              <th className="px-6 py-3 text-right">Entry</th>
              <th className="px-6 py-3 text-right">Current</th>
              <th className="px-6 py-3 text-right">Size</th>
              <th className="px-6 py-3 text-right">PnL</th>
              <th className="px-6 py-3 text-left">Model</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">EdgeScore</th>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-8 text-center text-slate-500 text-sm">
                  No positions yet. The Simulation Turbine will generate strategies.
                </td>
              </tr>
            )}
            {trades.map((trade) => (
              <tr
                key={trade.id}
                className="border-b border-predict-border/50 table-row-hover"
              >
                <td className="px-6 py-3 text-sm font-mono text-slate-300 max-w-[200px] truncate">
                  {trade.marketId}
                </td>
                <td className="px-6 py-3">
                  <span className={`font-bold text-sm ${trade.side === "YES" ? "text-green-400" : "text-red-400"}`}>
                    {trade.side}
                  </span>
                </td>
                <td className="px-6 py-3 text-right font-mono text-sm">{trade.entryPrice.toFixed(3)}</td>
                <td className="px-6 py-3 text-right font-mono text-sm">{trade.currentPrice.toFixed(3)}</td>
                <td className="px-6 py-3 text-right font-mono text-sm">${trade.sizeUsd.toFixed(2)}</td>
                <td className={`px-6 py-3 text-right font-mono text-sm font-bold ${trade.pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                  {trade.pnl >= 0 ? "+" : ""}${trade.pnl.toFixed(2)}
                </td>
                <td className="px-6 py-3 text-xs text-slate-400">{trade.modelName}</td>
                <td className="px-6 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    trade.status === "open" ? "bg-green-500/20 text-green-400" :
                    trade.status === "stopped" ? "bg-red-500/20 text-red-400" :
                    "bg-slate-500/20 text-slate-400"
                  }`}>
                    {trade.status}
                  </span>
                </td>
                <td className="px-6 py-3 font-mono text-sm text-slate-400">{trade.edgeScoreAtEntry.toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
