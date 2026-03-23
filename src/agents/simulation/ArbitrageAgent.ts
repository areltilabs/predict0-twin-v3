// =============================================================================
// PREDICT0 TWIN v3 — Arbitrage Agent (Simulation Turbine Agent #1)
// Phase 3: Simulation Turbine
// =============================================================================
// Runs Model 1 (Sum-to-One Arbitrage) and Model 2 (Temporal/Latency Arbitrage)
// across all markets. Produces AgentStrategy proposals for the Orchestrator.
// =============================================================================

import type { MarketData, AgentStrategy } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import { sumToOneArbitrage, temporalLatencyArbitrage } from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { INITIAL_BANKROLL } from "../../lib/config";

export async function runArbitrageAgent(
  polymarketMarkets: MarketData[],
  kalshiMarkets: MarketData[]
): Promise<AgentStrategy[]> {
  const strategies: AgentStrategy[] = [];
  const now = new Date().toISOString();

  // --- Model 1: Sum-to-One Arbitrage (on all markets) ---
  const allMarkets = [...polymarketMarkets, ...kalshiMarkets];
  for (const market of allMarkets) {
    const signal = sumToOneArbitrage(market);
    if (signal.side === "HOLD" || signal.confidence < 0.1) continue;

    const factors = computeAllFactors(market);
    const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

    strategies.push({
      id: `arb-s2o-${market.id}-${Date.now()}`,
      agentName: "ArbitrageAgent",
      strategyHash: generateStrategyHash(market.id, signal.side, signal.modelName, market.yesPrice),
      marketId: market.id,
      platform: market.platform,
      side: signal.side,
      entryPrice: signal.side === "YES" ? market.yesPrice : market.noPrice,
      confidence: signal.confidence,
      expectedEdge: signal.expectedEdge,
      winRate: signal.confidence * 0.8, // Conservative win-rate estimate
      modelName: "SumToOneArbitrage",
      edgeScoreSnapshot: edgeScoreOutput,
      createdAt: now,
      status: "pending",
    });
  }

  // --- Model 2: Temporal/Latency Arbitrage (cross-platform) ---
  // Match markets between Polymarket and Kalshi by category + keyword similarity
  for (const pm of polymarketMarkets) {
    // Simple matching: find Kalshi markets in the same category
    const matches = kalshiMarkets.filter(
      (k) => k.category.toLowerCase() === pm.category.toLowerCase()
    );

    for (const km of matches) {
      const signal = temporalLatencyArbitrage(pm, km);
      if (!signal || signal.side === "HOLD" || signal.confidence < 0.1) continue;

      const factors = computeAllFactors(pm);
      const edgeScoreOutput = computeEdgeScore(pm, factors, INITIAL_BANKROLL);

      strategies.push({
        id: `arb-temp-${pm.id}-${km.id}-${Date.now()}`,
        agentName: "ArbitrageAgent",
        strategyHash: generateStrategyHash(pm.id, signal.side, signal.modelName, pm.yesPrice),
        marketId: pm.id,
        platform: pm.platform,
        side: signal.side,
        entryPrice: signal.side === "YES" ? pm.yesPrice : pm.noPrice,
        confidence: signal.confidence,
        expectedEdge: signal.expectedEdge,
        winRate: signal.confidence * 0.75,
        modelName: "TemporalLatencyArbitrage",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }
  }

  return strategies;
}
