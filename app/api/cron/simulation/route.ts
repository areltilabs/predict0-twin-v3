// =============================================================================
// PREDICT0 TWIN v3 — Simulation Turbine Cron (Vercel Cron every 4h)
// Phase 3+4: Simulation Turbine + Live Execution
// =============================================================================
// This cron endpoint runs the full Simulation Turbine pipeline:
// 1. Orchestrator runs all 6 agents
// 2. Monte-Carlo backtests + deduplication
// 3. Approved strategies are passed to Execution Agent
// =============================================================================

import { NextRequest, NextResponse } from "next/server";
import { runSimulationTurbine } from "@/src/agents/simulation/Orchestrator";
import { executeBatch } from "@/src/agents/live/ExecutionAgent";
import { CRON_SECRET, PAPER_MODE } from "@/src/lib/config";

// Vercel Cron config: every 4 hours
export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes max

export async function GET(request: NextRequest) {
  // Verify cron secret (Vercel sends this automatically)
  const authHeader = request.headers.get("authorization");
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    console.log("[CRON:Simulation] Starting Simulation Turbine...");
    console.log(`[CRON:Simulation] PAPER_MODE: ${PAPER_MODE} (always true)`);

    // Step 1: Run full simulation pipeline
    const decision = await runSimulationTurbine();

    console.log(
      `[CRON:Simulation] Orchestrator decision: ${decision.approvedStrategies.length} approved / ${decision.rejectedStrategies.length} rejected`
    );

    // Step 2: Pass approved strategies to Live Execution Agent
    const executedTrades = executeBatch(decision.approvedStrategies);

    // Step 3: Return summary
    return NextResponse.json({
      success: true,
      paperMode: PAPER_MODE,
      timestamp: decision.timestamp,
      simulation: {
        totalStrategies: decision.totalSimulated,
        approved: decision.approvedStrategies.length,
        rejected: decision.rejectedStrategies.length,
        passRate: (decision.passRate * 100).toFixed(1) + "%",
      },
      execution: {
        tradesExecuted: executedTrades.length,
        trades: executedTrades.map((t) => ({
          id: t.id,
          marketId: t.marketId,
          side: t.side,
          entryPrice: t.entryPrice,
          sizeUsd: t.sizeUsd,
          model: t.modelName,
        })),
      },
    });
  } catch (error) {
    console.error("[CRON:Simulation] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
