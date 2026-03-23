// =============================================================================
// PREDICT0 TWIN v3 — Copy & Whale Agent (Simulation Turbine Agent #3)
// Phase 3: Simulation Turbine
// =============================================================================
// Runs Model 4 (Copy-Trading Smart Money): tracks leaderboard + rising traders
// with PNL spikes. In production, uses on-chain wallet tracking.
// For paper mode, simulates smart-money flow from volume/price patterns.
// =============================================================================

import type { MarketData, AgentStrategy, DBCopiedTrader } from "../../lib/types";
import { computeAllFactors } from "../../lib/edgeScore/factors";
import { computeEdgeScore } from "../../lib/edgeScore/engine";
import { copyTradingSmartMoney } from "../../models/botModels";
import { generateStrategyHash } from "../../lib/utils/hash";
import { INITIAL_BANKROLL } from "../../lib/config";

// ---------------------------------------------------------------------------
// Mock leaderboard of smart-money wallets
// In production, this would be fetched from on-chain data / Polymarket API
// ---------------------------------------------------------------------------
const MOCK_SMART_WALLETS: DBCopiedTrader[] = [
  {
    id: "sw-001",
    wallet_address: "0xSmart...Alpha1",
    platform: "polymarket",
    pnl_30d: 45_000,
    win_rate: 0.72,
    trade_count: 156,
    last_updated: new Date().toISOString(),
  },
  {
    id: "sw-002",
    wallet_address: "0xSmart...Alpha2",
    platform: "polymarket",
    pnl_30d: 32_000,
    win_rate: 0.68,
    trade_count: 89,
    last_updated: new Date().toISOString(),
  },
  {
    id: "sw-003",
    wallet_address: "0xWhale...Beta1",
    platform: "polymarket",
    pnl_30d: 78_000,
    win_rate: 0.65,
    trade_count: 210,
    last_updated: new Date().toISOString(),
  },
];

/**
 * Simulate smart-money bias from market data.
 * In production, this would analyze actual wallet activity.
 */
function estimateSmartMoneyBias(
  market: MarketData
): { side: "YES" | "NO"; strength: number } | undefined {
  // Heuristic: if price moved strongly in one direction with high volume,
  // smart money likely drove the move
  const isHighVolume = market.volume24h > 20_000;
  const isStrongYes = market.yesPrice > 0.65;
  const isStrongNo = market.noPrice > 0.65;

  if (isHighVolume && isStrongYes) {
    return { side: "YES", strength: 0.5 + (market.yesPrice - 0.65) * 2 };
  }
  if (isHighVolume && isStrongNo) {
    return { side: "NO", strength: 0.5 + (market.noPrice - 0.65) * 2 };
  }

  return undefined;
}

export async function runCopyWhaleAgent(
  markets: MarketData[]
): Promise<AgentStrategy[]> {
  const strategies: AgentStrategy[] = [];
  const now = new Date().toISOString();

  // Log tracked wallets (would be stored in Supabase in production)
  console.log(
    `[CopyWhaleAgent] Tracking ${MOCK_SMART_WALLETS.length} smart wallets`
  );

  for (const market of markets) {
    const smartMoneyBias = estimateSmartMoneyBias(market);
    const signal = copyTradingSmartMoney(market, smartMoneyBias);

    if (signal.side === "HOLD" || signal.confidence < 0.2) continue;

    const factors = computeAllFactors(market);
    const edgeScoreOutput = computeEdgeScore(market, factors, INITIAL_BANKROLL);

    strategies.push({
      id: `copy-${market.id}-${Date.now()}`,
      agentName: "CopyWhaleAgent",
      strategyHash: generateStrategyHash(market.id, signal.side, signal.modelName, market.yesPrice),
      marketId: market.id,
      platform: market.platform,
      side: signal.side,
      entryPrice: signal.side === "YES" ? market.yesPrice : market.noPrice,
      confidence: signal.confidence,
      expectedEdge: signal.expectedEdge,
      winRate: signal.confidence * 0.65,
      modelName: "CopyTradingSmartMoney",
      edgeScoreSnapshot: edgeScoreOutput,
      createdAt: now,
      status: "pending",
    });
  }

  return strategies;
}
