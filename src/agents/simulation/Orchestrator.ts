// =============================================================================
// PREDICT0 TWIN v3 — Orchestrator (Simulation Turbine Brain)
// Phase 3: Simulation Turbine
// =============================================================================
// The Orchestrator:
// 1. Collects strategy proposals from all 6 simulation agents
// 2. Deduplicates via strategy_hash (zero redundancy)
// 3. Monte-Carlo backtests each unique strategy
// 4. Computes Sharpe ratio
// 5. Feeds ONLY >65% win-rate strategies to the Live Turbine
// =============================================================================

import type {
  AgentStrategy,
  MonteCarloResult,
  OrchestratorDecision,
  MarketData,
} from "../../lib/types";
import { isDuplicateStrategy } from "../../lib/utils/hash";
import {
  MIN_WIN_RATE_THRESHOLD,
  MIN_EDGE_SCORE_FOR_LIVE,
  MONTE_CARLO_SIMULATIONS,
  MIN_SHARPE_RATIO,
} from "../../lib/config";
import { fetchPolymarketMarkets } from "../../lib/polymarket/client";
import { fetchKalshiMarkets } from "../../lib/kalshi/client";
import { runArbitrageAgent } from "./ArbitrageAgent";
import { runMomentumAgent } from "./MomentumAgent";
import { runCopyWhaleAgent } from "./CopyWhaleAgent";
import { runNewMarketAgent } from "./NewMarketAgent";
import { runResearchAgent } from "./ResearchAgent";
import { runLongshotEventAgent } from "./LongshotEventAgent";

// ---------------------------------------------------------------------------
// Monte Carlo Backtest (simplified simulation)
// ---------------------------------------------------------------------------
/**
 * Run N Monte Carlo simulations for a given strategy.
 * Each simulation randomly samples outcomes based on the strategy's confidence
 * and expected edge, then computes win rate and Sharpe ratio.
 */
function monteCarloBacktest(
  strategy: AgentStrategy,
  numSimulations: number = MONTE_CARLO_SIMULATIONS
): MonteCarloResult {
  let wins = 0;
  let totalReturn = 0;
  const returns: number[] = [];

  for (let i = 0; i < numSimulations; i++) {
    // Simulate outcome based on confidence as probability
    const rand = Math.random();
    const isWin = rand < strategy.confidence;

    // Simulate PnL
    const pnl = isWin
      ? strategy.expectedEdge * (1 + Math.random() * 0.5) // Winners: edge * 1-1.5x
      : -(0.5 + Math.random() * 0.5); // Losers: -50% to -100% of position

    if (isWin) wins++;
    totalReturn += pnl;
    returns.push(pnl);
  }

  const simulatedWinRate = wins / numSimulations;

  // Sharpe Ratio = mean(returns) / std(returns)
  const meanReturn = totalReturn / numSimulations;
  const variance =
    returns.reduce((sum, r) => sum + (r - meanReturn) ** 2, 0) / numSimulations;
  const stdDev = Math.sqrt(variance);
  const sharpeRatio = stdDev > 0 ? meanReturn / stdDev : 0;

  // Max drawdown (simplified: worst streak)
  let maxDrawdown = 0;
  let runningPnl = 0;
  let peak = 0;
  for (const r of returns) {
    runningPnl += r;
    if (runningPnl > peak) peak = runningPnl;
    const drawdown = peak - runningPnl;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }

  const passed =
    simulatedWinRate >= MIN_WIN_RATE_THRESHOLD &&
    sharpeRatio >= MIN_SHARPE_RATIO;

  return {
    strategyId: strategy.id,
    simulatedWinRate,
    sharpeRatio,
    maxDrawdown,
    passed,
  };
}

// ---------------------------------------------------------------------------
// Deduplication via strategy_hash
// ---------------------------------------------------------------------------
function deduplicateStrategies(
  strategies: AgentStrategy[]
): AgentStrategy[] {
  const seen = new Set<string>();
  const unique: AgentStrategy[] = [];

  for (const strategy of strategies) {
    if (!isDuplicateStrategy(strategy.strategyHash, seen)) {
      seen.add(strategy.strategyHash);
      unique.push(strategy);
    }
  }

  return unique;
}

// ---------------------------------------------------------------------------
// MAIN ORCHESTRATOR PIPELINE
// ---------------------------------------------------------------------------
/**
 * Run the full Simulation Turbine:
 * 1. Fetch all markets from both platforms
 * 2. Run all 6 agents in parallel
 * 3. Deduplicate strategies
 * 4. Monte-Carlo backtest each
 * 5. Return approved strategies for Live Turbine
 */
export async function runSimulationTurbine(): Promise<OrchestratorDecision> {
  const now = new Date().toISOString();

  // Step 1: Fetch markets
  const [polymarketMarkets, kalshiMarkets] = await Promise.all([
    fetchPolymarketMarkets(50),
    fetchKalshiMarkets(50),
  ]);

  const allMarkets: MarketData[] = [...polymarketMarkets, ...kalshiMarkets];
  console.log(
    `[Orchestrator] Fetched ${polymarketMarkets.length} Polymarket + ${kalshiMarkets.length} Kalshi markets`
  );

  // Step 2: Run all 6 agents in parallel
  const [
    arbitrageStrategies,
    momentumStrategies,
    copyWhaleStrategies,
    newMarketStrategies,
    researchResult,
    longshotStrategies,
  ] = await Promise.all([
    runArbitrageAgent(polymarketMarkets, kalshiMarkets),
    runMomentumAgent(allMarkets),
    runCopyWhaleAgent(allMarkets),
    runNewMarketAgent(allMarkets),
    runResearchAgent(polymarketMarkets, kalshiMarkets),
    runLongshotEventAgent(allMarkets),
  ]);

  // Collect all strategy proposals
  const allStrategies: AgentStrategy[] = [
    ...arbitrageStrategies,
    ...momentumStrategies,
    ...copyWhaleStrategies,
    ...newMarketStrategies,
    ...researchResult.strategies,
    ...longshotStrategies,
  ];

  console.log(
    `[Orchestrator] ${allStrategies.length} total strategies from 6 agents`
  );

  // Step 3: Deduplicate
  const uniqueStrategies = deduplicateStrategies(allStrategies);
  console.log(
    `[Orchestrator] ${uniqueStrategies.length} unique after deduplication (removed ${allStrategies.length - uniqueStrategies.length} duplicates)`
  );

  // Step 4: Monte-Carlo backtest each strategy
  const approved: AgentStrategy[] = [];
  const rejected: AgentStrategy[] = [];

  for (const strategy of uniqueStrategies) {
    const mcResult = monteCarloBacktest(strategy);

    // Also check EdgeScore threshold
    const edgeScore = strategy.edgeScoreSnapshot.edgeScore;
    const passesEdgeScore = edgeScore >= MIN_EDGE_SCORE_FOR_LIVE;

    if (mcResult.passed && passesEdgeScore) {
      strategy.status = "approved";
      strategy.winRate = mcResult.simulatedWinRate;
      approved.push(strategy);
    } else {
      strategy.status = "rejected";
      rejected.push(strategy);
    }
  }

  console.log(
    `[Orchestrator] Approved: ${approved.length} | Rejected: ${rejected.length} | Pass rate: ${((approved.length / Math.max(uniqueStrategies.length, 1)) * 100).toFixed(1)}%`
  );

  // Step 5: Return decision
  const decision: OrchestratorDecision = {
    approvedStrategies: approved,
    rejectedStrategies: rejected,
    totalSimulated: uniqueStrategies.length,
    passRate: approved.length / Math.max(uniqueStrategies.length, 1),
    timestamp: now,
  };

  return decision;
}
