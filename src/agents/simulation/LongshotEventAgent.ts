// =============================================================================
// PREDICT0 TWIN v3 — Longshot & Event Agent (Simulation Turbine Agent #6)
// Phase 3: Simulation Turbine
// =============================================================================
// Runs Model 5 (Reverse-Consensus), Model 8 (Longshot Low-Prob Hunter),
// and Model 9 (Structured Event Models). Specializes in asymmetric bets
// and event-driven opportunities.
// =============================================================================

import type { MarketData, AgentStrategy } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import {
  reverseConsensus,
  longshotLowProbHunter,
  structuredEventModels,
} from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { INITIAL_BANKROLL } from "../../lib/config";

export async function runLongshotEventAgent(
  markets: MarketData[]
): Promise<AgentStrategy[]> {
  const strategies: AgentStrategy[] = [];
  const now = new Date().toISOString();

  for (const market of markets) {
    const factors = computeAllFactors(market);
    const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

    // --- Model 5: Reverse-Consensus ---
    const rcSignal = reverseConsensus(market);
    if (rcSignal.side !== "HOLD" && rcSignal.confidence > 0.15) {
      strategies.push({
        id: `long-rc-${market.id}-${Date.now()}`,
        agentName: "LongshotEventAgent",
        strategyHash: generateStrategyHash(market.id, rcSignal.side, rcSignal.modelName, market.yesPrice),
        marketId: market.id,
        platform: market.platform,
        side: rcSignal.side,
        entryPrice: rcSignal.side === "YES" ? market.yesPrice : market.noPrice,
        confidence: rcSignal.confidence,
        expectedEdge: rcSignal.expectedEdge,
        winRate: rcSignal.confidence * 0.5, // Contrarian = lower base win rate
        modelName: "ReverseConsensus",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }

    // --- Model 8: Longshot Low-Prob Hunter ---
    const lsSignal = longshotLowProbHunter(market);
    if (lsSignal.side !== "HOLD" && lsSignal.confidence > 0.1) {
      strategies.push({
        id: `long-ls-${market.id}-${Date.now()}`,
        agentName: "LongshotEventAgent",
        strategyHash: generateStrategyHash(market.id, lsSignal.side, lsSignal.modelName, market.yesPrice),
        marketId: market.id,
        platform: market.platform,
        side: lsSignal.side,
        entryPrice: lsSignal.side === "YES" ? market.yesPrice : market.noPrice,
        confidence: lsSignal.confidence,
        expectedEdge: lsSignal.expectedEdge,
        winRate: lsSignal.confidence * 0.3, // Longshots rarely hit but pay big
        modelName: "LongshotLowProbHunter",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }

    // --- Model 9: Structured Event Models ---
    const seSignal = structuredEventModels(market);
    if (seSignal.side !== "HOLD" && seSignal.confidence > 0.2) {
      strategies.push({
        id: `long-se-${market.id}-${Date.now()}`,
        agentName: "LongshotEventAgent",
        strategyHash: generateStrategyHash(market.id, seSignal.side, seSignal.modelName, market.yesPrice),
        marketId: market.id,
        platform: market.platform,
        side: seSignal.side,
        entryPrice: seSignal.side === "YES" ? market.yesPrice : market.noPrice,
        confidence: seSignal.confidence,
        expectedEdge: seSignal.expectedEdge,
        winRate: seSignal.confidence * 0.6,
        modelName: "StructuredEventModels",
        edgeScoreSnapshot: edgeScoreOutput,
        createdAt: now,
        status: "pending",
      });
    }
  }

  return strategies;
}
