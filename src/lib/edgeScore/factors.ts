// =============================================================================
// PREDICT0 TWIN v3 — Factor Computation (Data Collectors)
// Phase 1: Foundation
// =============================================================================
// Each function computes one of the 8 EdgeScore sub-factors from raw market data.
// In production, these would call real APIs. Here they use intelligent heuristics
// on the data available from Gamma API / Kalshi / order books.
// =============================================================================

import type { MarketData, EdgeScoreFactors } from "../types";
import { clamp } from "../utils/clamp";

// ---------------------------------------------------------------------------
// V_score: Volume Health (0–100)
// Measures authenticity, acceleration, and organic growth of bets.
// ---------------------------------------------------------------------------
export function computeVolumeHealth(market: MarketData): number {
  // Base: normalize 24h volume against total volume (velocity)
  const velocity =
    market.totalVolume > 0 ? market.volume24h / market.totalVolume : 0;

  // Higher velocity = more active market (cap at 100)
  // A velocity of 0.05 (5% daily turnover) = solid → ~70 score
  const velocityScore = clamp(velocity * 1400, 0, 100);

  // Penalize very low absolute volume (under $1000 total = suspicious)
  const absoluteFloor = market.totalVolume < 1000 ? 0.5 : 1.0;

  // Bonus for healthy 24h volume > $10k
  const volumeBonus = market.volume24h > 10_000 ? 10 : 0;

  return clamp(velocityScore * absoluteFloor + volumeBonus, 0, 100);
}

// ---------------------------------------------------------------------------
// L_score: Liquidity Depth (0–100)
// Order-book depth, slippage at current implied price.
// ---------------------------------------------------------------------------
export function computeLiquidityDepth(market: MarketData): number {
  // If we have order book data, use it
  if (market.orderBook) {
    const bidDepth = market.orderBook.bids.reduce((sum, b) => sum + b.size, 0);
    const askDepth = market.orderBook.asks.reduce((sum, a) => sum + a.size, 0);
    const totalDepth = bidDepth + askDepth;

    // $50k depth = 100, $0 = 0
    const depthScore = clamp((totalDepth / 50_000) * 100, 0, 100);

    // Spread penalty: tighter spread = better
    const bestBid = market.orderBook.bids[0]?.price ?? 0;
    const bestAsk = market.orderBook.asks[0]?.price ?? 1;
    const spread = bestAsk - bestBid;
    const spreadPenalty = clamp(spread * 200, 0, 30); // 0.15 spread = -30

    return clamp(depthScore - spreadPenalty, 0, 100);
  }

  // Fallback: use reported liquidity
  return clamp((market.liquidity / 100_000) * 100, 0, 100);
}

// ---------------------------------------------------------------------------
// T_score: Market Structure (0–100)
// Resolution certainty, time-to-expiry, correlated events.
// ---------------------------------------------------------------------------
export function computeMarketStructure(market: MarketData): number {
  const now = Date.now();
  const expiry = new Date(market.endDate).getTime();
  const hoursToExpiry = (expiry - now) / (1000 * 60 * 60);

  // Markets with clear end dates score higher
  let structureScore = 60; // base for valid market

  // Time-to-expiry scoring:
  // Very short (<1h) = risky, medium (1-72h) = sweet spot, long (>30d) = uncertain
  if (hoursToExpiry < 1) {
    structureScore = 30; // Too close to expiry
  } else if (hoursToExpiry < 72) {
    structureScore = 85; // Sweet spot
  } else if (hoursToExpiry < 168) {
    structureScore = 75; // Good
  } else if (hoursToExpiry < 720) {
    structureScore = 65; // Moderate uncertainty
  } else {
    structureScore = 50; // Long-dated, hard to predict
  }

  // Active markets get a bonus
  if (market.active) structureScore += 5;

  // Category bonus for well-defined categories
  const clearCategories = ["politics", "sports", "crypto", "economics", "science"];
  if (clearCategories.includes(market.category?.toLowerCase())) {
    structureScore += 5;
  }

  return clamp(structureScore, 0, 100);
}

// ---------------------------------------------------------------------------
// SW_score: Smart Money Flow (0–100)
// Placeholder: In production, uses on-chain wallet tracking via viem.
// For paper mode, estimates from volume patterns + price action.
// ---------------------------------------------------------------------------
export function computeSmartMoneyFlow(market: MarketData): number {
  // Heuristic: markets with high volume AND prices near extremes (>0.85 or <0.15)
  // suggest smart money has already moved the price
  const yesPrice = market.yesPrice;
  const isExtreme = yesPrice > 0.85 || yesPrice < 0.15;
  const isHighVolume = market.volume24h > 5_000;

  let smartMoneyScore = 50; // neutral baseline

  if (isExtreme && isHighVolume) {
    smartMoneyScore = 75; // Smart money likely positioned
  } else if (isHighVolume && !isExtreme) {
    smartMoneyScore = 60; // Active but uncertain
  } else if (isExtreme && !isHighVolume) {
    smartMoneyScore = 40; // Could be manipulation without volume
  }

  return clamp(smartMoneyScore, 0, 100);
}

// ---------------------------------------------------------------------------
// SC_score: Manipulation Risk (0–100, higher = SAFER)
// Detects whale bets, wash-trading, opposite-side spoofing.
// NOTE: This is INVERSE — low SC_score means HIGH manipulation risk.
// ---------------------------------------------------------------------------
export function computeManipulationRisk(market: MarketData): number {
  let safetyScore = 80; // Start optimistic

  // Low liquidity + high volume = suspicious
  if (market.liquidity < 5_000 && market.volume24h > 50_000) {
    safetyScore -= 40; // Likely wash trading
  }

  // Very new markets with sudden volume = suspicious
  if (market.totalVolume < 10_000 && market.volume24h > market.totalVolume * 0.5) {
    safetyScore -= 25;
  }

  // Markets with extremely lopsided prices and low volume = potential spoofing
  const priceDelta = Math.abs(market.yesPrice - 0.5);
  if (priceDelta > 0.45 && market.volume24h < 1_000) {
    safetyScore -= 20;
  }

  return clamp(safetyScore, 0, 100);
}

// ---------------------------------------------------------------------------
// D_score: Creator/Platform Trust (0–100)
// Based on platform history, resolved markets, LP trust.
// ---------------------------------------------------------------------------
export function computeCreatorTrust(market: MarketData): number {
  // Polymarket and Kalshi are established — base trust is high
  let trustScore = market.platform === "polymarket" ? 75 : 70;

  // Active markets on established platforms get a trust bonus
  if (market.active) trustScore += 5;

  // High total volume indicates trusted market
  if (market.totalVolume > 100_000) trustScore += 10;
  if (market.totalVolume > 1_000_000) trustScore += 5;

  return clamp(trustScore, 0, 100);
}

// ---------------------------------------------------------------------------
// C_score: Community/Sentiment (0–100)
// Placeholder: In production, calls X search, Google Trends, news APIs.
// For paper mode, uses volume and category as proxy for buzz.
// ---------------------------------------------------------------------------
export function computeCommunitySentiment(market: MarketData): number {
  let sentimentScore = 50; // neutral baseline

  // High volume markets tend to have high community interest
  if (market.volume24h > 50_000) sentimentScore += 20;
  else if (market.volume24h > 10_000) sentimentScore += 10;

  // Trending categories get sentiment boost
  const trendingCategories = ["politics", "crypto", "sports", "ai"];
  if (trendingCategories.includes(market.category?.toLowerCase())) {
    sentimentScore += 10;
  }

  return clamp(sentimentScore, 0, 100);
}

// ---------------------------------------------------------------------------
// TX_score: Transaction Flow (0–100)
// Unique bettors, bot ratio, unusual patterns.
// ---------------------------------------------------------------------------
export function computeTransactionFlow(market: MarketData): number {
  // Heuristic based on volume diversity
  // Higher total volume with moderate 24h = organic participation
  const diversityRatio =
    market.totalVolume > 0
      ? 1 - market.volume24h / market.totalVolume
      : 0;

  // Diversity ratio of 0.9+ = many unique participants over time
  let txScore = clamp(diversityRatio * 100, 0, 80);

  // Bonus for significant absolute volume (suggests many participants)
  if (market.totalVolume > 50_000) txScore += 10;
  if (market.totalVolume > 500_000) txScore += 10;

  return clamp(txScore, 0, 100);
}

// ---------------------------------------------------------------------------
// MASTER: Compute All 8 Factors from Market Data
// ---------------------------------------------------------------------------
export function computeAllFactors(market: MarketData): EdgeScoreFactors {
  return {
    V_score: computeVolumeHealth(market),
    L_score: computeLiquidityDepth(market),
    T_score: computeMarketStructure(market),
    SW_score: computeSmartMoneyFlow(market),
    SC_score: computeManipulationRisk(market),
    D_score: computeCreatorTrust(market),
    C_score: computeCommunitySentiment(market),
    TX_score: computeTransactionFlow(market),
  };
}
