// =============================================================================
// PREDICT0 TWIN v3 — Trades API
// Phase 4: Live Execution
// =============================================================================
// Returns current paper-trade positions and bankroll status.
// =============================================================================

import { NextResponse } from "next/server";
import { getAllTrades, getOpenTrades, getClosedTrades } from "@/src/agents/live/ExecutionAgent";
import { getBankroll, getWinRate, getTotalReturn, getReturnPct } from "@/src/lib/risk/riskManager";
import { PAPER_MODE } from "@/src/lib/config";

export const runtime = "nodejs";

export async function GET() {
  try {
    const bankroll = getBankroll();

    return NextResponse.json({
      success: true,
      paperMode: PAPER_MODE,
      bankroll: {
        ...bankroll,
        winRate: getWinRate(),
        totalReturn: getTotalReturn(),
        returnPct: getReturnPct(),
      },
      trades: {
        open: getOpenTrades(),
        closed: getClosedTrades(),
        total: getAllTrades().length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API:Trades] Error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
