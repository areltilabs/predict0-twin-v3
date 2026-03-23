// =============================================================================
// PREDICT0 TWIN v3 — Markets API (EdgeScore for all markets)
// Phase 2+3: Dashboard + Simulation
// =============================================================================
// Returns EdgeScore analysis for all active markets.
// =============================================================================

import { NextResponse } from "next/server";
import { fetchPolymarketMarkets } from "@/src/lib/polymarket/client";
import { fetchKalshiMarkets } from "@/src/lib/kalshi/client";
import { computeAllFactors } from "@/src/lib/edgeScore/factors";
import { computeEdgeScore } from "@/src/lib/edgeScore/engine";
import { getAdaptiveWeights } from "@/src/lib/learning/adaptiveWeights";
import { INITIAL_BANKROLL } from "@/src/lib/config";

export const runtime = "nodejs";
export const revalidate = 120; // Cache for 2 minutes

export async function GET() {
  try {
    const [polyMarkets, kalshiMarkets] = await Promise.all([
      fetchPolymarketMarkets(50),
      fetchKalshiMarkets(50),
    ]);

    const allMarkets = [...polyMarkets, ...kalshiMarkets];
    const weights = getAdaptiveWeights();

    const scores = allMarkets.map((market) => {
      const factors = computeAllFactors(market);
      return computeEdgeScore(market, factors, INITIAL_BANKROLL, weights);
    });

    // Sort by EdgeScore descending
    scores.sort((a, b) => b.edgeScore - a.edgeScore);

    return NextResponse.json({
      success: true,
      count: scores.length,
      scores,
      weights,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API:Markets] Error:", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
