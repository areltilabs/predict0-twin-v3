// =============================================================================
// PREDICT0 TWIN v3 — Agents API
// Phase 3: Simulation Turbine
// =============================================================================
// Returns current agent status and learning metrics.
// =============================================================================

import { NextResponse } from "next/server";
import { getAdaptiveWeights, getWeightDrift, getLearningHistory } from "@/src/lib/learning/adaptiveWeights";
import { PAPER_MODE } from "@/src/lib/config";

export const runtime = "nodejs";

export async function GET() {
  try {
    const weights = getAdaptiveWeights();
    const drift = getWeightDrift();
    const history = getLearningHistory();

    return NextResponse.json({
      success: true,
      paperMode: PAPER_MODE,
      agents: {
        simulation: [
          { name: "ArbitrageAgent", models: ["SumToOneArbitrage", "TemporalLatencyArbitrage"], status: "ready" },
          { name: "MomentumAgent", models: ["DipCheapSideMomentum"], status: "ready" },
          { name: "CopyWhaleAgent", models: ["CopyTradingSmartMoney"], status: "ready" },
          { name: "NewMarketAgent", models: ["MarketMakingLiquidityFarming", "InformationLogicalArbitrage"], status: "ready" },
          { name: "ResearchAgent", models: ["All 9 models (consensus)"], status: "ready" },
          { name: "LongshotEventAgent", models: ["ReverseConsensus", "LongshotLowProbHunter", "StructuredEventModels"], status: "ready" },
        ],
        live: [
          { name: "ExecutionAgent", models: ["Paper execution"], status: "ready" },
        ],
        orchestrator: {
          name: "Orchestrator",
          status: "ready",
          lastRun: null,
        },
      },
      learning: {
        currentWeights: weights,
        weightDrift: drift,
        tradesLearned: history.length,
        recentUpdates: history.slice(-10),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API:Agents] Error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
