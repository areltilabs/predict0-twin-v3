// =============================================================================
// PREDICT0 TWIN v3 — Main Dashboard Page
// Phase 2: Dashboard
// =============================================================================
// Viral screenshot-style dashboard with:
// - Header with PREDICT0 branding + paper mode indicator + panic button
// - Stat cards: bankroll, PnL, win rate, open positions, agent status
// - EdgeScore table with all scored markets
// - Positions table
// - Agent activity log
// =============================================================================

"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  PREDICT0EdgeScoreOutput,
  PaperTrade,
  VirtualBankroll,
} from "@/src/lib/types";
import StatCard from "./components/ui/StatCard";
import PanicButton from "./components/ui/PanicButton";
import EdgeScoreTable from "./components/tables/EdgeScoreTable";
import PositionsTable from "./components/tables/PositionsTable";
import AgentLogTable from "./components/tables/AgentLogTable";

// ---------------------------------------------------------------------------
// Mock initial data (replaced by API calls once backend is running)
// ---------------------------------------------------------------------------
import { getMockMarkets } from "@/src/lib/polymarket/client";
import { getKalshiMockMarkets } from "@/src/lib/kalshi/client";
import { computeAllFactors } from "@/src/lib/edgeScore/factors";
import { computeEdgeScore } from "@/src/lib/edgeScore/engine";
import { INITIAL_BANKROLL } from "@/src/lib/config";

function generateInitialScores(): PREDICT0EdgeScoreOutput[] {
  const allMarkets = [...getMockMarkets(), ...getKalshiMockMarkets()];
  return allMarkets.map((market) => {
    const factors = computeAllFactors(market);
    return computeEdgeScore(market, factors, INITIAL_BANKROLL);
  });
}

interface AgentLogEntry {
  id: string;
  agentName: string;
  action: string;
  details: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Dashboard Component
// ---------------------------------------------------------------------------
export default function Dashboard() {
  const [scores, setScores] = useState<PREDICT0EdgeScoreOutput[]>([]);
  const [trades] = useState<PaperTrade[]>([]);
  const [bankroll] = useState<VirtualBankroll>({
    totalBalance: INITIAL_BANKROLL,
    initialBalance: INITIAL_BANKROLL,
    dailyPnl: 0,
    dailyLossLimit: 100,
    openPositionCount: 0,
    totalTradeCount: 0,
    winCount: 0,
    lossCount: 0,
    isPanicStopped: false,
    lastResetDate: new Date().toISOString().split("T")[0],
  });
  const [isPanic, setIsPanic] = useState(false);
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Compute initial scores on mount
  useEffect(() => {
    const initialScores = generateInitialScores();
    setScores(initialScores);

    // Mock agent log entries
    setAgentLogs([
      {
        id: "log-001",
        agentName: "Orchestrator",
        action: "INIT",
        details: "Twin Turbine Engine initialized. Paper mode active.",
        createdAt: new Date().toISOString(),
      },
      {
        id: "log-002",
        agentName: "ResearchAgent",
        action: "SCAN",
        details: `Scored ${initialScores.length} markets via EdgeScore engine.`,
        createdAt: new Date().toISOString(),
      },
      {
        id: "log-003",
        agentName: "ArbitrageAgent",
        action: "CHECK",
        details: "Scanning for sum-to-one and temporal arbitrage opportunities...",
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  // Refresh handler
  const handleRefresh = useCallback(() => {
    const newScores = generateInitialScores();
    setScores(newScores);
    setLastRefresh(new Date());

    setAgentLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        agentName: "Orchestrator",
        action: "REFRESH",
        details: `Rescored ${newScores.length} markets. ${newScores.filter((s) => s.edgeScore >= 65).length} passed threshold.`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  // Panic toggle
  const handlePanicToggle = useCallback(() => {
    setIsPanic((prev) => {
      const next = !prev;
      setAgentLogs((logs) => [
        {
          id: `log-${Date.now()}`,
          agentName: "Orchestrator",
          action: next ? "PANIC_ON" : "PANIC_OFF",
          details: next
            ? "🛑 PANIC STOP activated. All trading halted."
            : "✅ Panic stop deactivated. Trading resumed.",
          createdAt: new Date().toISOString(),
        },
        ...logs,
      ]);
      return next;
    });
  }, []);

  // Stats
  const avgEdgeScore =
    scores.length > 0
      ? scores.reduce((sum, s) => sum + s.edgeScore, 0) / scores.length
      : 0;
  const highEdge = scores.filter((s) => s.edgeScore >= 65).length;
  const totalReturn = bankroll.totalBalance - bankroll.initialBalance;
  const winRate =
    bankroll.winCount + bankroll.lossCount > 0
      ? (bankroll.winCount / (bankroll.winCount + bankroll.lossCount)) * 100
      : 0;

  return (
    <div className="min-h-screen bg-predict-bg">
      {/* ================================================================== */}
      {/* HEADER */}
      {/* ================================================================== */}
      <header className="border-b border-predict-border bg-predict-card/50 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight">
              <span className="text-predict-accent">PREDICT0</span>{" "}
              <span className="text-slate-300">TWIN</span>{" "}
              <span className="text-xs text-slate-500 font-mono">v3</span>
            </h1>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/30">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-xs text-green-400 font-medium">PAPER MODE</span>
            </div>
            {isPanic && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 animate-pulse">
                <span className="text-xs text-red-400 font-bold">🛑 PANIC ACTIVE</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleRefresh}
              className="px-4 py-2 rounded-lg bg-predict-card border border-predict-border text-sm text-slate-300 hover:bg-predict-border transition-colors"
            >
              ↻ Refresh
            </button>
            <PanicButton isPanicActive={isPanic} onTogglePanic={handlePanicToggle} />
          </div>
        </div>
      </header>

      {/* ================================================================== */}
      {/* MAIN CONTENT */}
      {/* ================================================================== */}
      <main className="max-w-[1600px] mx-auto px-6 py-8 space-y-8">
        {/* ---- Stat Cards Row ---- */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            label="Bankroll"
            value={`$${bankroll.totalBalance.toLocaleString()}`}
            icon="💰"
            glowColor="#6366f1"
          />
          <StatCard
            label="Daily PnL"
            value={`${totalReturn >= 0 ? "+" : ""}$${bankroll.dailyPnl.toFixed(2)}`}
            trend={bankroll.dailyPnl >= 0 ? "up" : "down"}
            subValue={`Total: ${totalReturn >= 0 ? "+" : ""}$${totalReturn.toFixed(2)}`}
            icon="📈"
          />
          <StatCard
            label="Win Rate"
            value={`${winRate.toFixed(1)}%`}
            subValue={`${bankroll.winCount}W / ${bankroll.lossCount}L`}
            icon="🎯"
          />
          <StatCard
            label="Open Positions"
            value={bankroll.openPositionCount}
            subValue={`of ${20} max`}
            icon="📊"
          />
          <StatCard
            label="Avg EdgeScore"
            value={avgEdgeScore.toFixed(1)}
            subValue={`${highEdge} above threshold`}
            icon="⚡"
            glowColor={avgEdgeScore >= 65 ? "#22c55e" : "#eab308"}
          />
          <StatCard
            label="Markets Scanned"
            value={scores.length}
            subValue={`Updated ${lastRefresh.toLocaleTimeString()}`}
            icon="🔍"
          />
        </div>

        {/* ---- EdgeScore Rankings ---- */}
        <EdgeScoreTable scores={scores} />

        {/* ---- Two-column: Positions + Agent Log ---- */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <PositionsTable trades={trades} />
          <AgentLogTable logs={agentLogs} />
        </div>

        {/* ---- Footer ---- */}
        <footer className="text-center text-xs text-slate-600 py-8 border-t border-predict-border">
          <p>PREDICT0 TWIN v3 — Twin Turbine Engine with Zer0 Advisor EdgeScore Intelligence</p>
          <p className="mt-1">
            PAPER-TRADING SIMULATION ONLY. No real money. No real orders. No financial advice.
          </p>
        </footer>
      </main>
    </div>
  );
}
