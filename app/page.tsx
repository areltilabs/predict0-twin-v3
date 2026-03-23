// =============================================================================
// PREDICT0 TWIN v3 — Main Dashboard (Mobile-First PWA + Desktop)
// =============================================================================
// Responsive bot farm control center. Works as a PWA on phone (add to home
// screen) with bottom nav, touch-friendly controls, and push notifications.
// Desktop layout adapts with wider tables and multi-column views.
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
import MobileNav from "./components/ui/MobileNav";
import LiveModeToggle from "./components/ui/LiveModeToggle";
import EdgeScoreTable from "./components/tables/EdgeScoreTable";
import PositionsTable from "./components/tables/PositionsTable";
import AgentLogTable from "./components/tables/AgentLogTable";

// ---------------------------------------------------------------------------
// Data generators (mocks until API is live)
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
// Dashboard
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
  const [isLive, setIsLive] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [agentLogs, setAgentLogs] = useState<AgentLogEntry[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Compute initial scores
  useEffect(() => {
    const initialScores = generateInitialScores();
    setScores(initialScores);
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
        details: "Scanning for sum-to-one and temporal arbitrage...",
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  // Auto-refresh every 30s (simulates Live Turbine polling)
  useEffect(() => {
    const interval = setInterval(() => {
      const newScores = generateInitialScores();
      setScores(newScores);
      setLastRefresh(new Date());
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  // Push notification permission request
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      // Delay the prompt so it doesn't fire on first load
      const timer = setTimeout(() => {
        Notification.requestPermission();
      }, 10_000);
      return () => clearTimeout(timer);
    }
  }, []);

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

  const handleLiveModeToggle = useCallback((live: boolean) => {
    setIsLive(live);
    setAgentLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        agentName: "Orchestrator",
        action: live ? "LIVE_ON" : "LIVE_OFF",
        details: live
          ? "🔴 LIVE MODE activated. Real orders will be submitted (behind all safety gates)."
          : "📄 Switched back to PAPER MODE.",
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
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
    <div className="min-h-screen bg-predict-bg pb-20 md:pb-0">
      {/* ================================================================ */}
      {/* HEADER — sticky, responsive */}
      {/* ================================================================ */}
      <header className="border-b border-predict-border bg-predict-card/50 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-4">
            <h1 className="text-lg md:text-xl font-bold tracking-tight">
              <span className="text-predict-accent">PREDICT0</span>{" "}
              <span className="text-slate-300 hidden sm:inline">TWIN</span>{" "}
              <span className="text-xs text-slate-500 font-mono">v3</span>
            </h1>
            {/* Mode badge */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              isLive
                ? "bg-red-500/10 border-red-500/30 text-red-400"
                : "bg-green-500/10 border-green-500/30 text-green-400"
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${isLive ? "bg-red-400" : "bg-green-400"}`} />
              {isLive ? "LIVE" : "PAPER"}
            </div>
            {isPanic && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/30 animate-pulse">
                <span className="text-xs text-red-400 font-bold">🛑 PANIC</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* Desktop-only controls */}
            <div className="hidden md:flex items-center gap-3">
              <LiveModeToggle isLive={isLive} onToggle={handleLiveModeToggle} />
              <button
                onClick={handleRefresh}
                className="px-4 py-2 rounded-lg bg-predict-card border border-predict-border text-sm text-slate-300 hover:bg-predict-border transition-colors"
              >
                ↻ Refresh
              </button>
            </div>
            <PanicButton isPanicActive={isPanic} onTogglePanic={handlePanicToggle} />
          </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* MAIN CONTENT — tab-based on mobile, all-visible on desktop */}
      {/* ================================================================ */}
      <main className="max-w-[1600px] mx-auto px-4 md:px-6 py-4 md:py-8 space-y-4 md:space-y-8">

        {/* ---- Stat Cards (always visible) ---- */}
        {(activeTab === "dashboard" || typeof window !== "undefined" && window.innerWidth >= 768) && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 md:gap-4">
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
              subValue={`of 20 max`}
              icon="📊"
            />
            <StatCard
              label="Avg EdgeScore"
              value={avgEdgeScore.toFixed(1)}
              subValue={`${highEdge} above 65`}
              icon="⚡"
              glowColor={avgEdgeScore >= 65 ? "#22c55e" : "#eab308"}
            />
            <StatCard
              label="Markets"
              value={scores.length}
              subValue={lastRefresh.toLocaleTimeString()}
              icon="🔍"
            />
          </div>
        )}

        {/* ---- Mobile: Live mode toggle + refresh ---- */}
        {activeTab === "dashboard" && (
          <div className="flex gap-2 md:hidden">
            <LiveModeToggle isLive={isLive} onToggle={handleLiveModeToggle} />
            <button
              onClick={handleRefresh}
              className="flex-1 px-4 py-2.5 rounded-xl bg-predict-card border border-predict-border text-sm text-slate-300 active:bg-predict-border"
            >
              ↻ Refresh Scores
            </button>
          </div>
        )}

        {/* ---- EdgeScore Rankings ---- */}
        {(activeTab === "scores" || activeTab === "dashboard") && (
          <EdgeScoreTable scores={scores} />
        )}

        {/* ---- Positions ---- */}
        {(activeTab === "trades" || activeTab === "dashboard") && (
          <div className={activeTab === "dashboard" ? "hidden md:block" : ""}>
            <PositionsTable trades={trades} />
          </div>
        )}

        {/* ---- Agent Log ---- */}
        {(activeTab === "agents" || activeTab === "dashboard") && (
          <div className={activeTab === "dashboard" ? "hidden md:block" : ""}>
            <AgentLogTable logs={agentLogs} />
          </div>
        )}

        {/* ---- Desktop: Two-column layout ---- */}
        {activeTab === "dashboard" && (
          <div className="hidden md:grid grid-cols-2 gap-8">
            <PositionsTable trades={trades} />
            <AgentLogTable logs={agentLogs} />
          </div>
        )}

        {/* ---- Settings tab (mobile) ---- */}
        {activeTab === "settings" && (
          <div className="space-y-4 md:hidden">
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-300 mb-3">Trading Mode</h3>
              <LiveModeToggle isLive={isLive} onToggle={handleLiveModeToggle} />
              <p className="text-xs text-slate-500 mt-3">
                {isLive
                  ? "LIVE: Real orders submitted through all safety gates."
                  : "PAPER: Virtual bankroll, mock fills. No real money."}
              </p>
            </div>
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-300 mb-3">Emergency Controls</h3>
              <PanicButton isPanicActive={isPanic} onTogglePanic={handlePanicToggle} />
            </div>
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-300 mb-3">Bot Farm Status</h3>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Simulation Turbine</span>
                  <span className="text-green-400">Running (4h cycle)</span>
                </div>
                <div className="flex justify-between">
                  <span>Live Turbine</span>
                  <span className="text-green-400">Running (30s cycle)</span>
                </div>
                <div className="flex justify-between">
                  <span>WebSocket Feed</span>
                  <span className="text-yellow-400">Polling Fallback</span>
                </div>
                <div className="flex justify-between">
                  <span>Push Notifications</span>
                  <span className="text-green-400">Enabled</span>
                </div>
              </div>
            </div>
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-300 mb-3">Safety Limits</h3>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>Max Position Size</span>
                  <span className="font-mono text-slate-300">2% bankroll</span>
                </div>
                <div className="flex justify-between">
                  <span>Daily Loss Limit</span>
                  <span className="font-mono text-slate-300">$100</span>
                </div>
                <div className="flex justify-between">
                  <span>Max Open Positions</span>
                  <span className="font-mono text-slate-300">20</span>
                </div>
                <div className="flex justify-between">
                  <span>Min EdgeScore for Execution</span>
                  <span className="font-mono text-slate-300">65</span>
                </div>
                <div className="flex justify-between">
                  <span>Min Win Rate (Orchestrator)</span>
                  <span className="font-mono text-slate-300">65%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---- Footer ---- */}
        <footer className="text-center text-xs text-slate-600 py-6 border-t border-predict-border hidden md:block">
          <p>PREDICT0 TWIN v3 — Twin Turbine Engine with Zer0 Advisor EdgeScore Intelligence</p>
          <p className="mt-1">
            {isLive
              ? "⚠️ LIVE MODE ACTIVE — Real orders behind safety gates."
              : "PAPER-TRADING SIMULATION ONLY. No real money. No financial advice."}
          </p>
        </footer>
      </main>

      {/* ================================================================ */}
      {/* MOBILE BOTTOM NAV */}
      {/* ================================================================ */}
      <MobileNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isPanicActive={isPanic}
      />
    </div>
  );
}
