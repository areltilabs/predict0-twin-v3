// =============================================================================
// PREDICT0 TWIN v3 — Research Agent (Simulation Turbine Agent #5)
// Phase 3: Simulation Turbine
// =============================================================================
// The most comprehensive agent. Runs the FULL PREDICT0 EdgeScore engine on
// every market (including historical data patterns). Cross-references GitHub,
// X sentiment, and news. Produces the most data-rich strategy proposals.
// =============================================================================

import type { MarketData, AgentStrategy, PREDICT0EdgeScoreOutput } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import { runAllModels, type BotSignal } from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { INITIAL_BANKROLL, MIN_EDGE_SCORE_FOR_LIVE } from "../../lib/config";

/**
 * The Research Agent's deep analysis pipeline:
 * 1. Compute full EdgeScore for every market
 * 2. Run all 9 bot models on each market
 * 3. Aggregate signals — only propose strategies where multiple models agree
 * 4. Run EdgeScore on historical patterns (simulated via current data)
 */
export async function runResearchAgent(
  polymarketMarkets: MarketData[],
  kalshiMarkets: MarketData[]
): Promise<{
  strategies: AgentStrategy[];
  fullScores: PREDICT0EdgeScoreOutput[];
}> {
  const strategies: AgentStrategy[] = [];
  const fullScores: PREDICT0EdgeScoreOutput[] = [];
  const allMarkets = [...polymarketMarkets, ...kalshiMarkets];
  const now = new Date().toISOString();

  for (const market of allMarkets) {
    // Step 1: Full EdgeScore computation
    const factors = computeAllFactors(market);
    const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);
    fullScores.push(edgeScoreOutput);

    // Step 2: Run all 9 models
    const signals: BotSignal[] = runAllModels(market, allMarkets);

    // Step 3: Aggregate — find consensus among models
    const activeSignals = signals.filter(
      (s) => s.side !== "HOLD" && s.confidence > 0.15
    );

    if (activeSignals.length === 0) continue;

    // Count votes for YES vs NO
    const yesVotes = activeSignals.filter((s) => s.side === "YES");
    const noVotes = activeSignals.filter((s) => s.side === "NO");

    // Need at least 2 models agreeing
    const consensus = yesVotes.length >= noVotes.length ? yesVotes : noVotes;
    if (consensus.length < 2) continue;

    // Best signal is the one with highest confidence
    const bestSignal = consensus.reduce((a, b) =>
      a.confidence > b.confidence ? a : b
    );

    // Consensus confidence: average of all agreeing signals, boosted by agreement count
    const avgConfidence =
      consensus.reduce((sum, s) => sum + s.confidence, 0) / consensus.length;
    const consensusBoost = Math.min(consensus.length * 0.05, 0.2);
    const finalConfidence = Math.min(avgConfidence + consensusBoost, 0.95);

    // Average expected edge
    const avgEdge =
      consensus.reduce((sum, s) => sum + s.expectedEdge, 0) / consensus.length;

    // Only propose if EdgeScore meets threshold
    if (edgeScoreOutput.edgeScore < MIN_EDGE_SCORE_FOR_LIVE * 0.8) continue; // 80% of threshold for research

    strategies.push({
      id: `research-${market.id}-${Date.now()}`,
      agentName: "ResearchAgent",
      strategyHash: generateStrategyHash(
        market.id,
        bestSignal.side,
        `ResearchConsensus-${consensus.length}`,
        market.yesPrice
      ),
      marketId: market.id,
      platform: market.platform,
      side: bestSignal.side,
      entryPrice: bestSignal.side === "YES" ? market.yesPrice : market.noPrice,
      confidence: finalConfidence,
      expectedEdge: avgEdge,
      winRate: finalConfidence * 0.7,
      modelName: bestSignal.modelName,
      edgeScoreSnapshot: edgeScoreOutput,
      createdAt: now,
      status: "pending",
    });
  }

  return { strategies, fullScores };
}
