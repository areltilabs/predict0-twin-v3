// =============================================================================
// PREDICT0 TWIN v3 — Live Turbine Cron (every 30–60s)
// Phase 4: Live Execution (PAPER-SIMULATION ONLY)
// =============================================================================
// This cron updates open positions with current prices, checks stop-losses
// and take-profits, and feeds results to the learning module.
// =============================================================================

import { NextRequest, NextResponse } from "next/server";
import {
  getOpenTrades,
  updateOpenPositions,
} from "@/src/agents/live/ExecutionAgent";
import { fetchPolymarketMarkets } from "@/src/lib/polymarket/client";
import { fetchKalshiMarkets } from "@/src/lib/kalshi/client";
import { getBankroll, isPanicActive } from "@/src/lib/risk/riskManager";
import { CRON_SECRET, PAPER_MODE } from "@/src/lib/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Check panic state
    if (isPanicActive()) {
      return NextResponse.json({
        success: true,
        paperMode: PAPER_MODE,
        message: "Panic stop active. Skipping position updates.",
        openPositions: getOpenTrades().length,
      });
    }

    const openTrades = getOpenTrades();
    if (openTrades.length === 0) {
      return NextResponse.json({
        success: true,
        paperMode: PAPER_MODE,
        message: "No open positions to update.",
      });
    }

    // Fetch current prices
    const [polyMarkets, kalshiMarkets] = await Promise.all([
      fetchPolymarketMarkets(100),
      fetchKalshiMarkets(100),
    ]);

    // Build price map
    const priceMap = new Map<string, { yesPrice: number; noPrice: number }>();
    for (const m of [...polyMarkets, ...kalshiMarkets]) {
      priceMap.set(m.id, { yesPrice: m.yesPrice, noPrice: m.noPrice });
    }

    // Update positions
    const { closed, updated } = updateOpenPositions(priceMap);

    // Get bankroll status
    const bankroll = getBankroll();

    return NextResponse.json({
      success: true,
      paperMode: PAPER_MODE,
      timestamp: new Date().toISOString(),
      positions: {
        open: updated.length,
        closedThisCycle: closed.length,
        closedTrades: closed.map((t) => ({
          id: t.id,
          marketId: t.marketId,
          pnl: t.pnl,
          status: t.status,
        })),
      },
      bankroll: {
        balance: bankroll.totalBalance,
        dailyPnl: bankroll.dailyPnl,
        isPanicStopped: bankroll.isPanicStopped,
      },
    });
  } catch (error) {
    console.error("[CRON:Live] Error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
