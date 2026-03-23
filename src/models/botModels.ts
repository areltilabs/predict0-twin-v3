// =============================================================================
// PREDICT0 TWIN v3 — 9 Winning Bot Models
// Phase 3: Simulation Turbine
// =============================================================================
// Each of the 9 proven 2026 winning bot models is implemented as a pure
// function that takes market data and returns a signal + confidence.
// =============================================================================

import type { MarketData, BotModelName } from "../lib/types";
import { clamp } from "../lib/utils/clamp";

// ---------------------------------------------------------------------------
// Universal Signal Output from Each Model
// ---------------------------------------------------------------------------
export interface BotSignal {
  modelName: BotModelName;
  marketId: string;
  side: "YES" | "NO" | "HOLD";
  confidence: number;         // 0–1
  expectedEdge: number;       // expected value as decimal (e.g. 0.12 = 12%)
  rationale: string;
}

// ---------------------------------------------------------------------------
// MODEL 1: Sum-to-One Arbitrage
// Detects when YES + NO prices don't sum to ~1.0 (minus vig)
// ---------------------------------------------------------------------------
export function sumToOneArbitrage(market: MarketData): BotSignal {
  const sum = market.yesPrice + market.noPrice;
  const deviation = Math.abs(sum - 1.0);

  // If sum < 0.97 → both sides are cheap → buy the cheaper one
  // If sum > 1.03 → both sides are expensive → arb opportunity via sell
  let side: "YES" | "NO" | "HOLD" = "HOLD";
  let confidence = 0;
  let expectedEdge = 0;
  let rationale = "No sum-to-one arbitrage detected.";

  if (sum < 0.97) {
    side = market.yesPrice < market.noPrice ? "YES" : "NO";
    expectedEdge = (1 - sum) / 2;
    confidence = clamp(deviation * 10, 0, 1);
    rationale = `Sum=${sum.toFixed(3)} < 0.97. Both sides underpriced. Edge: ${(expectedEdge * 100).toFixed(1)}%.`;
  } else if (sum > 1.03) {
    // Overshoot — usually means heavy vig, but can be exploited
    side = market.yesPrice > market.noPrice ? "NO" : "YES";
    expectedEdge = (sum - 1) / 2;
    confidence = clamp(deviation * 8, 0, 0.8);
    rationale = `Sum=${sum.toFixed(3)} > 1.03. Potential overpricing. Edge: ${(expectedEdge * 100).toFixed(1)}%.`;
  }

  return { modelName: "SumToOneArbitrage", marketId: market.id, side, confidence, expectedEdge, rationale };
}

// ---------------------------------------------------------------------------
// MODEL 2: Temporal/Latency Arbitrage
// Cross-platform price discrepancy between Polymarket and Kalshi
// ---------------------------------------------------------------------------
export function temporalLatencyArbitrage(
  polyMarket: MarketData | null,
  kalshiMarket: MarketData | null
): BotSignal | null {
  if (!polyMarket || !kalshiMarket) return null;

  const priceDiff = Math.abs(polyMarket.yesPrice - kalshiMarket.yesPrice);

  if (priceDiff < 0.03) {
    return {
      modelName: "TemporalLatencyArbitrage",
      marketId: polyMarket.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: `Cross-platform spread too narrow (${(priceDiff * 100).toFixed(1)}%).`,
    };
  }

  // Buy cheap side on the cheaper platform
  const side = polyMarket.yesPrice < kalshiMarket.yesPrice ? "YES" : "NO";
  const expectedEdge = priceDiff / 2;
  const confidence = clamp(priceDiff * 5, 0, 0.9);

  return {
    modelName: "TemporalLatencyArbitrage",
    marketId: polyMarket.id,
    side,
    confidence,
    expectedEdge,
    rationale: `Cross-platform spread: ${(priceDiff * 100).toFixed(1)}% (Poly: ${polyMarket.yesPrice.toFixed(3)} vs Kalshi: ${kalshiMarket.yesPrice.toFixed(3)}).`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 3: Dip/Cheap-Side Momentum
// Buy when price dips below rolling average with volume confirmation
// ---------------------------------------------------------------------------
export function dipCheapSideMomentum(market: MarketData): BotSignal {
  // Cheap side = price significantly below 0.5 or above 0.5
  const cheapSide = market.yesPrice < 0.5 ? "YES" : "NO";
  const cheapPrice = cheapSide === "YES" ? market.yesPrice : market.noPrice;

  // The further from 0.5, the more potential upside
  const distanceFromMid = Math.abs(cheapPrice - 0.5);
  const hasVolume = market.volume24h > 5_000;

  let confidence = 0;
  let expectedEdge = 0;
  let side: "YES" | "NO" | "HOLD" = "HOLD";

  // Only trigger if the cheap side is really cheap (<0.30) with volume
  if (cheapPrice < 0.30 && hasVolume) {
    side = cheapSide;
    expectedEdge = distanceFromMid * 0.3; // Expect partial mean reversion
    confidence = clamp(distanceFromMid * 2, 0.1, 0.75);
  } else if (cheapPrice < 0.20) {
    // Ultra-cheap even without volume
    side = cheapSide;
    expectedEdge = distanceFromMid * 0.2;
    confidence = clamp(distanceFromMid * 1.5, 0.1, 0.6);
  }

  return {
    modelName: "DipCheapSideMomentum",
    marketId: market.id,
    side,
    confidence,
    expectedEdge,
    rationale: side === "HOLD"
      ? "No cheap-side momentum signal."
      : `${cheapSide} at ${cheapPrice.toFixed(3)} with ${hasVolume ? "confirmed" : "unconfirmed"} volume.`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 4: Copy-Trading Smart Money
// Mirror high-PNL wallets entering positions
// ---------------------------------------------------------------------------
export function copyTradingSmartMoney(
  market: MarketData,
  smartMoneyBias?: { side: "YES" | "NO"; strength: number }
): BotSignal {
  if (!smartMoneyBias || smartMoneyBias.strength < 0.3) {
    return {
      modelName: "CopyTradingSmartMoney",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: "No significant smart money flow detected.",
    };
  }

  return {
    modelName: "CopyTradingSmartMoney",
    marketId: market.id,
    side: smartMoneyBias.side,
    confidence: clamp(smartMoneyBias.strength, 0, 0.85),
    expectedEdge: smartMoneyBias.strength * 0.15,
    rationale: `Smart money ${smartMoneyBias.strength > 0.7 ? "heavily" : "moderately"} favoring ${smartMoneyBias.side}.`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 5: Reverse-Consensus
// Fade the crowd when sentiment is extremely one-sided
// ---------------------------------------------------------------------------
export function reverseConsensus(market: MarketData): BotSignal {
  // If >90% consensus on one side, fade it
  const isExtremeYes = market.yesPrice > 0.90;
  const isExtremeNo = market.noPrice > 0.90;

  if (!isExtremeYes && !isExtremeNo) {
    return {
      modelName: "ReverseConsensus",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: "No extreme consensus to fade.",
    };
  }

  const side = isExtremeYes ? "NO" : "YES";
  const extremePrice = isExtremeYes ? market.yesPrice : market.noPrice;
  const cheapPrice = 1 - extremePrice;
  const expectedEdge = cheapPrice * 0.5; // If the 10% side hits, big payout

  return {
    modelName: "ReverseConsensus",
    marketId: market.id,
    side,
    confidence: clamp(0.3 + (extremePrice - 0.9) * 3, 0.2, 0.6),
    expectedEdge,
    rationale: `Fading ${(extremePrice * 100).toFixed(0)}% consensus. Contrarian ${side} at ${cheapPrice.toFixed(3)}.`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 6: Market-Making / Liquidity Farming
// Provide liquidity near mid-price in wide-spread markets
// ---------------------------------------------------------------------------
export function marketMakingLiquidityFarming(market: MarketData): BotSignal {
  const spread = Math.abs(market.yesPrice + market.noPrice - 1);
  const hasWidth = market.orderBook
    ? (() => {
        const bestBid = market.orderBook.bids[0]?.price ?? 0;
        const bestAsk = market.orderBook.asks[0]?.price ?? 1;
        return bestAsk - bestBid;
      })()
    : spread;

  if (hasWidth < 0.03) {
    return {
      modelName: "MarketMakingLiquidityFarming",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: "Spread too tight for market-making.",
    };
  }

  // Market-make: buy the cheaper side near mid
  const side = market.yesPrice <= market.noPrice ? "YES" : "NO";
  const expectedEdge = hasWidth * 0.3; // Capture ~30% of spread

  return {
    modelName: "MarketMakingLiquidityFarming",
    marketId: market.id,
    side,
    confidence: clamp(hasWidth * 5, 0.2, 0.7),
    expectedEdge,
    rationale: `Spread: ${(hasWidth * 100).toFixed(1)}%. Market-making ${side} near midpoint.`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 7: Information/Logical Arbitrage
// Detect logical inconsistencies between correlated markets
// ---------------------------------------------------------------------------
export function informationLogicalArbitrage(
  markets: MarketData[]
): BotSignal[] {
  const signals: BotSignal[] = [];

  // Look for markets in same category with contradictory pricing
  const byCategory = new Map<string, MarketData[]>();
  for (const m of markets) {
    const list = byCategory.get(m.category) ?? [];
    list.push(m);
    byCategory.set(m.category, list);
  }

  for (const [, categoryMarkets] of byCategory) {
    if (categoryMarkets.length < 2) continue;

    // Simple check: two markets in same category, similar topic
    for (let i = 0; i < categoryMarkets.length - 1; i++) {
      for (let j = i + 1; j < categoryMarkets.length; j++) {
        const a = categoryMarkets[i];
        const b = categoryMarkets[j];

        // If both have extreme YES prices, potential inconsistency
        if (a.yesPrice > 0.7 && b.yesPrice > 0.7) {
          // Both can't be highly likely if they're related/contradictory
          signals.push({
            modelName: "InformationLogicalArbitrage",
            marketId: a.id,
            side: "NO",
            confidence: 0.3,
            expectedEdge: 0.05,
            rationale: `Potential logical inconsistency with ${b.id} — both priced >70% YES.`,
          });
        }
      }
    }
  }

  return signals;
}

// ---------------------------------------------------------------------------
// MODEL 8: Longshot / Low-Prob Hunter
// Find underpriced longshots with asymmetric payoff
// ---------------------------------------------------------------------------
export function longshotLowProbHunter(market: MarketData): BotSignal {
  const minPrice = Math.min(market.yesPrice, market.noPrice);
  const longshotSide: "YES" | "NO" = market.yesPrice < market.noPrice ? "YES" : "NO";

  // Only trigger on very cheap (<10¢) with enough liquidity
  if (minPrice > 0.10 || market.liquidity < 5_000) {
    return {
      modelName: "LongshotLowProbHunter",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: "No longshot opportunity (price too high or low liquidity).",
    };
  }

  // Asymmetric payoff: risk X cents, win (1 - X) dollars
  const expectedPayout = 1 / minPrice; // e.g. 5¢ → 20x payout
  const expectedEdge = minPrice * (expectedPayout - 1) * 0.1; // Adjusted for probability

  return {
    modelName: "LongshotLowProbHunter",
    marketId: market.id,
    side: longshotSide,
    confidence: clamp(0.15 + (0.1 - minPrice) * 2, 0.1, 0.4),
    expectedEdge,
    rationale: `Longshot ${longshotSide} at ${(minPrice * 100).toFixed(0)}¢ → ${expectedPayout.toFixed(0)}x potential payout.`,
  };
}

// ---------------------------------------------------------------------------
// MODEL 9: Structured Event Models
// Binary event probability modeling (elections, earnings, deadlines)
// ---------------------------------------------------------------------------
export function structuredEventModels(market: MarketData): BotSignal {
  // Check for event-driven categories
  const eventCategories = ["politics", "economics", "sports", "science"];
  const isEvent = eventCategories.includes(market.category?.toLowerCase());

  if (!isEvent) {
    return {
      modelName: "StructuredEventModels",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: "Non-event market — structured model not applicable.",
    };
  }

  // Simple Bayesian-style estimate:
  // If market is well-traded (high volume) and has moderate price, there may be edge
  const isWellTraded = market.totalVolume > 100_000;
  const isModerate = market.yesPrice > 0.25 && market.yesPrice < 0.75;

  if (!isWellTraded || !isModerate) {
    return {
      modelName: "StructuredEventModels",
      marketId: market.id,
      side: "HOLD",
      confidence: 0,
      expectedEdge: 0,
      rationale: isWellTraded
        ? "Price too extreme for structured model."
        : "Insufficient trading history for structured model.",
    };
  }

  // Slight lean toward the cheaper side in moderate-priced event markets
  const side = market.yesPrice < 0.5 ? "YES" : "NO";
  const cheapPrice = side === "YES" ? market.yesPrice : market.noPrice;

  return {
    modelName: "StructuredEventModels",
    marketId: market.id,
    side,
    confidence: clamp(0.4 + (0.5 - cheapPrice) * 2, 0.2, 0.65),
    expectedEdge: Math.abs(0.5 - cheapPrice) * 0.2,
    rationale: `Structured event model favors ${side} at ${cheapPrice.toFixed(3)} in ${market.category} market.`,
  };
}

// ---------------------------------------------------------------------------
// RUN ALL 9 MODELS on a single market (convenience function)
// ---------------------------------------------------------------------------
export function runAllModels(
  market: MarketData,
  allMarkets: MarketData[] = [],
  crossPlatformMatch?: MarketData | null,
  smartMoneyBias?: { side: "YES" | "NO"; strength: number }
): BotSignal[] {
  const signals: BotSignal[] = [];

  // Model 1: Sum-to-one
  signals.push(sumToOneArbitrage(market));

  // Model 2: Temporal/latency (needs cross-platform match)
  const temporal = temporalLatencyArbitrage(market, crossPlatformMatch ?? null);
  if (temporal) signals.push(temporal);

  // Model 3: Dip/cheap-side momentum
  signals.push(dipCheapSideMomentum(market));

  // Model 4: Copy-trading
  signals.push(copyTradingSmartMoney(market, smartMoneyBias));

  // Model 5: Reverse-consensus
  signals.push(reverseConsensus(market));

  // Model 6: Market-making
  signals.push(marketMakingLiquidityFarming(market));

  // Model 7: Information/logical arbitrage
  const infoSignals = informationLogicalArbitrage([market, ...allMarkets]);
  const relevantInfo = infoSignals.filter((s) => s.marketId === market.id);
  if (relevantInfo.length > 0) signals.push(...relevantInfo);
  else signals.push({
    modelName: "InformationLogicalArbitrage",
    marketId: market.id,
    side: "HOLD",
    confidence: 0,
    expectedEdge: 0,
    rationale: "No logical arbitrage detected for this market.",
  });

  // Model 8: Longshot
  signals.push(longshotLowProbHunter(market));

  // Model 9: Structured events
  signals.push(structuredEventModels(market));

  return signals;
}
