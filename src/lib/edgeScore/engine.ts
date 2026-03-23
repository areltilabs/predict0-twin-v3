// =============================================================================
// PREDICT0 TWIN v3 — EdgeScore Engine (Zer0 Advisor Intelligence Layer)
// Phase 1: Foundation
// =============================================================================
// This is the CORE intelligence. It computes a 0–100 EdgeScore from 8 weighted
// sub-scores, applies red-flag hard overrides, assigns risk tiers, generates
// advisor notes, and produces a full action plan — exactly like Zer0 did for
// Solana tokens, but adapted for Polymarket + Kalshi prediction markets.
// =============================================================================

import type {
  EdgeScoreFactors,
  RiskTier,
  ActionBias,
  Zer0AdvisorNote,
  ActionPlanSchema,
  PREDICT0EdgeScoreOutput,
  MarketData,
  FactorWeights,
} from "../types";
import { DEFAULT_FACTOR_WEIGHTS, RISK_TIERS, DISCLAIMERS } from "../config";
import { clamp } from "../utils/clamp";

// ---------------------------------------------------------------------------
// STEP 1: Base Aggregation Formula (EXACT from PRD)
// ---------------------------------------------------------------------------
/**
 * Compute the raw base EdgeScore using the weighted formula.
 *
 * Formula (verbatim from PRD):
 *   baseEdgeScore =
 *     0.15 * V_score +
 *     0.15 * L_score +
 *     0.15 * T_score +
 *     0.15 * SW_score +
 *     0.10 * D_score +
 *     0.10 * C_score +
 *     0.10 * TX_score -
 *     0.10 * (100 - SC_score);   // inverse manipulation penalty
 *
 * Result clamped to [0, 100].
 */
export function computeBaseEdgeScore(
  factors: EdgeScoreFactors,
  weights: FactorWeights = DEFAULT_FACTOR_WEIGHTS
): number {
  const baseEdgeScore =
    weights.V * factors.V_score +
    weights.L * factors.L_score +
    weights.T * factors.T_score +
    weights.SW * factors.SW_score +
    weights.D * factors.D_score +
    weights.C * factors.C_score +
    weights.TX * factors.TX_score -
    weights.SC * (100 - factors.SC_score); // Inverse manipulation penalty

  return clamp(baseEdgeScore, 0, 100);
}

// ---------------------------------------------------------------------------
// STEP 2: Red-Flag Rules (hard overrides — applied AFTER base score)
// ---------------------------------------------------------------------------
/**
 * Apply red-flag hard overrides exactly as specified in the PRD.
 * These can drastically reduce the score when dangerous patterns are detected.
 *
 * @param edgeScore       - The base score to modify
 * @param factors         - The 8 sub-scores
 * @param timeToExpiryMin - Minutes until market resolves
 * @param volumeSpikePct  - Percent spike in volume (e.g. 500 = 500%)
 * @returns { adjustedScore, redFlagNotes }
 */
export function applyRedFlagRules(
  edgeScore: number,
  factors: EdgeScoreFactors,
  timeToExpiryMin: number,
  volumeSpikePct: number
): { adjustedScore: number; redFlagNotes: string[] } {
  let score = edgeScore;
  const redFlagNotes: string[] = [];

  // Rule 1: Critical manipulation risk
  if (factors.SC_score < 30) {
    score = Math.min(score, 25);
    redFlagNotes.push("CRITICAL: Manipulation or scam-wallet activity detected.");
  }

  // Rule 2: Liquidity trap + volume spike (pump-and-dump pattern)
  if (factors.L_score < 20 && factors.V_score > 80) {
    score -= 25;
    redFlagNotes.push(
      "Liquidity trap + volume spike detected (pump-and-dump pattern)."
    );
  }

  // Rule 3: Untrusted creator + weak smart-money flow
  if (factors.D_score < 30 && factors.SW_score < 40) {
    score = Math.min(score, 35);
    redFlagNotes.push("Untrusted creator + weak smart-money flow.");
  }

  // Rule 4: Last-minute manipulation on short-expiry market
  if (timeToExpiryMin < 5 && volumeSpikePct > 500) {
    score -= 15;
    redFlagNotes.push(
      "Last-minute manipulation risk on short-expiry market."
    );
  }

  return {
    adjustedScore: clamp(score, 0, 100),
    redFlagNotes,
  };
}

// ---------------------------------------------------------------------------
// STEP 3: Risk Tier Assignment
// ---------------------------------------------------------------------------
/**
 * Map a clamped EdgeScore to its risk tier and action bias.
 */
export function assignRiskTier(edgeScore: number): ActionBias {
  const score = clamp(Math.round(edgeScore), 0, 100);

  for (const [tier, config] of Object.entries(RISK_TIERS)) {
    if (score >= config.min && score <= config.max) {
      return {
        tier: tier as RiskTier,
        maxBankrollPct: config.maxBankrollPct,
        recommendation: config.recommendation,
      };
    }
  }

  // Fallback (should never hit due to clamping)
  return {
    tier: "LIKELY TRAP",
    maxBankrollPct: 0,
    recommendation: "AVOID",
  };
}

// ---------------------------------------------------------------------------
// STEP 4: Advisor Notes Generation (exact triggers from PRD)
// ---------------------------------------------------------------------------
/**
 * Generate Zer0-style advisor notes based on factor thresholds.
 */
export function generateAdvisorNotes(
  factors: EdgeScoreFactors
): Zer0AdvisorNote[] {
  const notes: Zer0AdvisorNote[] = [];

  // V_score < 30 → "Volume appears artificial or wash-traded."
  if (factors.V_score < 30) {
    notes.push({
      trigger: "V_score < 30",
      severity: "WARNING",
      message: "Volume appears artificial or wash-traded.",
    });
  }

  // SW_score > 80 → "Smart money accumulating rapidly."
  if (factors.SW_score > 80) {
    notes.push({
      trigger: "SW_score > 80",
      severity: "INFO",
      message: "Smart money accumulating rapidly.",
    });
  }

  // SC_score < 30 → "CRITICAL: manipulation risk detected."
  if (factors.SC_score < 30) {
    notes.push({
      trigger: "SC_score < 30",
      severity: "CRITICAL",
      message: "CRITICAL: manipulation risk detected.",
    });
  }

  // Additional advisor notes for comprehensive coverage
  if (factors.L_score < 25) {
    notes.push({
      trigger: "L_score < 25",
      severity: "WARNING",
      message: "Low liquidity — expect high slippage on entry/exit.",
    });
  }

  if (factors.T_score > 85) {
    notes.push({
      trigger: "T_score > 85",
      severity: "INFO",
      message: "Strong market structure — high resolution certainty.",
    });
  }

  if (factors.D_score > 85) {
    notes.push({
      trigger: "D_score > 85",
      severity: "INFO",
      message: "Highly trusted platform/creator with strong resolution history.",
    });
  }

  if (factors.C_score > 80) {
    notes.push({
      trigger: "C_score > 80",
      severity: "INFO",
      message: "High community buzz — potential catalyst in play.",
    });
  }

  if (factors.TX_score < 25) {
    notes.push({
      trigger: "TX_score < 25",
      severity: "WARNING",
      message: "Low unique bettor count — thin participation.",
    });
  }

  if (factors.V_score > 85 && factors.L_score > 70) {
    notes.push({
      trigger: "V_score > 85 && L_score > 70",
      severity: "INFO",
      message: "Healthy volume with deep liquidity — strong market.",
    });
  }

  return notes;
}

// ---------------------------------------------------------------------------
// STEP 5: Action Plan Builder
// ---------------------------------------------------------------------------
/**
 * Build the action plan based on EdgeScore, risk tier, and market data.
 */
export function buildActionPlan(
  edgeScore: number,
  actionBias: ActionBias,
  market: MarketData,
  bankroll: number
): ActionPlanSchema {
  const sizeUsd = bankroll * actionBias.maxBankrollPct;
  const sizePct = actionBias.maxBankrollPct;

  // Determine side: if yesPrice < 0.5 and edge is high, lean YES; else NO
  const side: "YES" | "NO" | "HOLD" =
    actionBias.recommendation === "AVOID" || actionBias.recommendation === "WATCH ONLY"
      ? "HOLD"
      : market.yesPrice <= 0.5
        ? "YES"
        : "NO";

  // Entry is current implied price
  const entryPrice = side === "YES" ? market.yesPrice : market.noPrice;

  // Target: move 15% toward resolution (1.0 for YES, 0.0 for NO)
  const targetPrice =
    side === "YES"
      ? clamp(entryPrice + (1 - entryPrice) * 0.15, 0, 1)
      : side === "NO"
        ? clamp(entryPrice + (1 - entryPrice) * 0.15, 0, 1) // NO shares also go to 1.0 if correct
        : entryPrice;

  // Stop loss: 10% adverse move
  const stopLoss =
    side === "YES"
      ? clamp(entryPrice * 0.90, 0, 1)
      : side === "NO"
        ? clamp(entryPrice * 0.90, 0, 1)
        : entryPrice;

  // Time horizon based on market expiry
  const msToExpiry = new Date(market.endDate).getTime() - Date.now();
  const hoursToExpiry = msToExpiry / (1000 * 60 * 60);
  const timeHorizon =
    hoursToExpiry < 24 ? `${Math.round(hoursToExpiry)}h` :
    hoursToExpiry < 168 ? `${Math.round(hoursToExpiry / 24)}d` :
    `${Math.round(hoursToExpiry / 168)}w`;

  const rationale =
    side === "HOLD"
      ? `EdgeScore ${edgeScore.toFixed(1)} — ${actionBias.tier}. No position recommended.`
      : `EdgeScore ${edgeScore.toFixed(1)} (${actionBias.tier}) signals ${actionBias.recommendation} on ${side} at ${entryPrice.toFixed(3)}.`;

  return {
    side,
    entryPrice,
    targetPrice,
    stopLoss,
    sizeUsd,
    sizePct,
    timeHorizon,
    rationale,
  };
}

// ---------------------------------------------------------------------------
// STEP 6: MAIN ENGINE — Full EdgeScore Computation
// ---------------------------------------------------------------------------
/**
 * The main entry point. Takes raw factors + market data and returns the
 * complete PREDICT0EdgeScoreOutput with all fields.
 *
 * This is the function every agent calls to score a market.
 */
export function computeEdgeScore(
  market: MarketData,
  factors: EdgeScoreFactors,
  bankroll: number,
  weights: FactorWeights = DEFAULT_FACTOR_WEIGHTS,
  timeToExpiryMin?: number,
  volumeSpikePct?: number
): PREDICT0EdgeScoreOutput {
  const now = new Date();

  // Step 1: Base score
  const baseScore = computeBaseEdgeScore(factors, weights);

  // Step 2: Compute time-to-expiry if not provided
  const expiryMs = new Date(market.endDate).getTime() - now.getTime();
  const expiryMin = timeToExpiryMin ?? Math.max(0, expiryMs / (1000 * 60));
  const spikePct = volumeSpikePct ?? 0;

  // Step 3: Red-flag overrides
  const { adjustedScore, redFlagNotes } = applyRedFlagRules(
    baseScore,
    factors,
    expiryMin,
    spikePct
  );

  // Step 4: Risk tier
  const actionBias = assignRiskTier(adjustedScore);

  // Step 5: Advisor notes
  const advisorNotes = generateAdvisorNotes(factors);

  // Step 6: Action plan
  const actionPlan = buildActionPlan(adjustedScore, actionBias, market, bankroll);

  // Step 7: Confidence estimate (based on data freshness and factor spread)
  const factorValues = Object.values(factors);
  const avgFactor = factorValues.reduce((a, b) => a + b, 0) / factorValues.length;
  const variance =
    factorValues.reduce((sum, v) => sum + (v - avgFactor) ** 2, 0) /
    factorValues.length;
  const confidence = clamp(1 - variance / 2500, 0, 1); // Lower variance = higher confidence

  // Step 8: Data lag estimate (mock: 2 minutes for live data)
  const dataLagMinutes = 2;

  // Step 9: Assemble full output
  const output: PREDICT0EdgeScoreOutput = {
    marketId: market.id,
    marketQuestion: market.question,
    platform: market.platform,
    edgeScore: Math.round(adjustedScore * 100) / 100,
    factors,
    riskTier: actionBias.tier,
    actionBias,
    actionPlan,
    advisorNotes,
    redFlagNotes,
    confidence: Math.round(confidence * 1000) / 1000,
    dataLagMinutes,
    disclaimers: DISCLAIMERS,
    timestamp: now.toISOString(),
  };

  return output;
}
