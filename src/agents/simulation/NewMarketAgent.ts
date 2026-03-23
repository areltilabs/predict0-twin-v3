// =============================================================================
// PREDICT0 TWIN v3 — New Market & Hidden Gem Agent (Simulation Turbine Agent #4)
// Phase 3: Simulation Turbine
// =============================================================================
// Scans for newly created markets that are underpriced relative to likely
// outcomes. Uses Model 6 (Market-Making) for wide-spread new markets
// and Model 7 (Information/Logical Arbitrage) for logical pricing errors.
// =============================================================================

import type { MarketData, AgentStrategy } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import {
  marketMakingLiquidityFarming,
  informationLogicalArbitrage,
} from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { INITIAL_BANKROLL } from "../../lib/config";

/**
 * Identify "new" or "hidden gem" markets:
 * - Low total volume (< $50k) but active
 * - Wide spreads (ripe for market-making)
 * - Recently created (proxy: low volume relative to end date distance)
 */
function isHiddenGem(market: MarketData): boolean {
  const isLowVolume = market.totalVolume < 50_000;
  const isActive = market.active;
  const hasTimeLeft =
    new Date(market.endDate).getTime() - Date.now() > 24 * 60 * 60 * 1000; // >1 day

  return isLowVolume && isActive && hasTimeLeft;
}

export async function runNewMarketAgent(
  markets: MarketData[]
): Promise<AgentStrategy[]> {
  const strategies: AgentStrategy[] = [];
  const now = new Date().toISOString();

  const hiddenGems = markets.filter(isHiddenGem);

  for (const market of hiddenGems) {
    // --- Model 6: Market-Making on wide-spread new markets ---
    const mmSignal = marketMakingLiquidityFarming(market);
    if (mmSignal.side !== "HOLD" && mmSignal.confidence > 0.15) {
      const factors = computeAllFactors(market);
      const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

      strategies.push({
        id: `new-mm-${market.id}-${Date.now()}`,
        agentName: "NewMarketAgent",
        strategyHash: generateStrategyHash(market.id, mmSignal.side, mmSignal.modelName, market.yesPrice),
        marketId: market.id,
        platform: market.platform,
        side: mmSignal.side,
        entryPrice: mmSignal.side === "YES" ? market.yesPrice : market.noPrice,
        confidence: mmSignal.confidence,
        expectedEdge: mmSignal.expectedEdge,
        winRate: mmSignal.confidence * 0.6,
        modelName: "MarketMakingLiquidityFarming",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }
  }

  // --- Model 7: Information/Logical Arbitrage across all markets ---
  const infoSignals = informationLogicalArbitrage(markets);
  for (const signal of infoSignals) {
    if (signal.side === "HOLD" || signal.confidence < 0.1) continue;

    const market = markets.find((m) => m.id === signal.marketId);
    if (!market) continue;

    const factors = computeAllFactors(market);
    const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

    strategies.push({
      id: `new-info-${market.id}-${Date.now()}`,
      agentName: "NewMarketAgent",
      strategyHash: generateStrategyHash(market.id, signal.side, signal.modelName, market.yesPrice),
      marketId: market.id,
      platform: market.platform,
      side: signal.side,
      entryPrice: signal.side === "YES" ? market.yesPrice : market.noPrice,
      confidence: signal.confidence,
      expectedEdge: signal.expectedEdge,
      winRate: signal.confidence * 0.55,
      modelName: "InformationLogicalArbitrage",
      edgeScoreSnapshot: edgeScoreOutput,
      createdAt: now,
      status: "pending",
    });
  }

  return strategies;
}
