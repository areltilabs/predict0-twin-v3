// =============================================================================
// PREDICT0 TWIN v3 — Momentum Agent (Simulation Turbine Agent #2)
// Phase 3: Simulation Turbine
// =============================================================================
// Runs Model 3 (Dip/Cheap-Side Momentum) + 5/15min HFT momentum signals
// from Binance/CoinGecko data for crypto-correlated markets.
// =============================================================================

import type { MarketData, AgentStrategy } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import { dipCheapSideMomentum } from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { fetchBinanceKlines, computeMomentumSignal } from "../../lib/gamma/client";
import { INITIAL_BANKROLL } from "../../lib/config";

export async function runMomentumAgent(
  markets: MarketData[]
): Promise<AgentStrategy[]> {
  const strategies: AgentStrategy[] = [];
  const now = new Date().toISOString();

  // --- Fetch momentum data for crypto-correlated markets ---
  const klines5m = await fetchBinanceKlines("BTCUSDT", "5m", 50);
  const klines15m = await fetchBinanceKlines("BTCUSDT", "15m", 50);
  const momentum5m = computeMomentumSignal(klines5m);
  const momentum15m = computeMomentumSignal(klines15m);

  for (const market of markets) {
    // --- Model 3: Dip/Cheap-Side Momentum ---
    const signal = dipCheapSideMomentum(market);

    if (signal.side !== "HOLD" && signal.confidence > 0.1) {
      const factors = computeAllFactors(market);
      const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

      // Boost confidence if crypto momentum aligns (for crypto markets)
      let adjustedConfidence = signal.confidence;
      if (market.category?.toLowerCase() === "crypto") {
        if (
          (signal.side === "YES" && momentum5m.direction === "bullish") ||
          (signal.side === "NO" && momentum5m.direction === "bearish")
        ) {
          adjustedConfidence = Math.min(adjustedConfidence + 0.1, 0.9);
        }

        // Extra boost for 15m confirmation
        if (
          (signal.side === "YES" && momentum15m.direction === "bullish") ||
          (signal.side === "NO" && momentum15m.direction === "bearish")
        ) {
          adjustedConfidence = Math.min(adjustedConfidence + 0.05, 0.9);
        }
      }

      strategies.push({
        id: `mom-dip-${market.id}-${Date.now()}`,
        agentName: "MomentumAgent",
        strategyHash: generateStrategyHash(market.id, signal.side, signal.modelName, market.yesPrice),
        marketId: market.id,
        platform: market.platform,
        side: signal.side,
        entryPrice: signal.side === "YES" ? market.yesPrice : market.noPrice,
        confidence: adjustedConfidence,
        expectedEdge: signal.expectedEdge,
        winRate: adjustedConfidence * 0.7,
        modelName: "DipCheapSideMomentum",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }
  }

  return strategies;
}
