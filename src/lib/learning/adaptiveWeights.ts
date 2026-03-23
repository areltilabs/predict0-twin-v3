// =============================================================================
// PREDICT0 TWIN v3 — Adaptive Learning (Weight Adjustment)
// Phase 5: Risk + Learning
// =============================================================================
// Implements the adaptive learning rule from the PRD:
// "Every resolved trade updates the weights of the 8 factors via simple
//  gradient-style adjustment."
//
// This creates a bidirectional learning loop between the Simulation and Live
// turbines: outcomes feed back to improve EdgeScore accuracy over time.
// =============================================================================

import type {
  FactorWeights,
  EdgeScoreFactors,
  LearningUpdate,
  PaperTrade,
} from "../types";
import { DEFAULT_FACTOR_WEIGHTS, LEARNING_RATE, MAX_WEIGHT_DRIFT } from "../config";
import { clamp } from "../utils/clamp";

// ---------------------------------------------------------------------------
// Current adaptive weights (starts at defaults, evolves with each trade)
// ---------------------------------------------------------------------------
let currentWeights: FactorWeights = { ...DEFAULT_FACTOR_WEIGHTS };
let learningHistory: LearningUpdate[] = [];

/**
 * Get current adaptive factor weights.
 */
export function getAdaptiveWeights(): FactorWeights {
  return { ...currentWeights };
}

/**
 * Reset weights to defaults.
 */
export function resetWeights(): void {
  currentWeights = { ...DEFAULT_FACTOR_WEIGHTS };
  learningHistory = [];
}

/**
 * Get learning history for analysis.
 */
export function getLearningHistory(): LearningUpdate[] {
  return [...learningHistory];
}

// ---------------------------------------------------------------------------
// Gradient-Style Weight Adjustment
// ---------------------------------------------------------------------------
/**
 * After a trade resolves (win or loss), adjust the 8 factor weights using
 * a simple gradient-style rule:
 *
 * For a WIN:  Increase weights of factors that were high at entry time
 *             (they correctly predicted the outcome)
 * For a LOSS: Decrease weights of factors that were high at entry time
 *             (they incorrectly predicted the outcome)
 *
 * The adjustment magnitude is proportional to:
 * - The learning rate (0.01 default)
 * - The factor's normalized score (0–1)
 * - The PnL magnitude (bigger wins/losses = bigger adjustments)
 *
 * All weights are clamped to stay within MAX_WEIGHT_DRIFT of their defaults.
 */
export function updateWeightsFromTrade(
  trade: PaperTrade,
  factorsAtEntry: EdgeScoreFactors
): LearningUpdate {
  const outcome: "win" | "loss" = trade.pnl > 0 ? "win" : "loss";
  const direction = outcome === "win" ? 1 : -1;

  // Normalize PnL impact (cap at 2x position size for stability)
  const pnlImpact = clamp(Math.abs(trade.pnl) / Math.max(trade.sizeUsd, 1), 0, 2);

  // Compute gradient adjustments for each factor
  const adjustments: Partial<FactorWeights> = {};

  // For each factor, the gradient is: direction * learningRate * normalizedScore * pnlImpact
  const factorMap: [keyof FactorWeights, number][] = [
    ["V", factorsAtEntry.V_score / 100],
    ["L", factorsAtEntry.L_score / 100],
    ["T", factorsAtEntry.T_score / 100],
    ["SW", factorsAtEntry.SW_score / 100],
    ["SC", factorsAtEntry.SC_score / 100],
    ["D", factorsAtEntry.D_score / 100],
    ["C", factorsAtEntry.C_score / 100],
    ["TX", factorsAtEntry.TX_score / 100],
  ];

  for (const [key, normalizedScore] of factorMap) {
    const gradient = direction * LEARNING_RATE * normalizedScore * pnlImpact;
    const newWeight = currentWeights[key] + gradient;

    // Clamp to stay within MAX_WEIGHT_DRIFT of default
    const defaultWeight = DEFAULT_FACTOR_WEIGHTS[key];
    const minWeight = defaultWeight - MAX_WEIGHT_DRIFT;
    const maxWeight = defaultWeight + MAX_WEIGHT_DRIFT;

    currentWeights[key] = clamp(newWeight, Math.max(minWeight, 0.01), maxWeight);
    adjustments[key] = gradient;
  }

  // Normalize weights so they still sum to ~1.0
  normalizeWeights();

  // Record the update
  const update: LearningUpdate = {
    tradeId: trade.id,
    outcome,
    edgeScoreAtEntry: trade.edgeScoreAtEntry,
    factorsAtEntry,
    pnl: trade.pnl,
    gradientAdjustments: adjustments,
  };

  learningHistory.push(update);

  console.log(
    `[AdaptiveLearn] ${outcome.toUpperCase()} on ${trade.marketId} | PnL: $${trade.pnl.toFixed(2)} | Adjustments applied to ${Object.keys(adjustments).length} factors`
  );

  return update;
}

// ---------------------------------------------------------------------------
// Weight Normalization
// ---------------------------------------------------------------------------
/**
 * Normalize weights so they approximately sum to 1.0.
 * This ensures the EdgeScore formula remains balanced.
 */
function normalizeWeights(): void {
  const sum = Object.values(currentWeights).reduce((a, b) => a + b, 0);
  if (sum === 0) {
    currentWeights = { ...DEFAULT_FACTOR_WEIGHTS };
    return;
  }

  for (const key of Object.keys(currentWeights) as (keyof FactorWeights)[]) {
    currentWeights[key] = currentWeights[key] / sum;
  }
}

// ---------------------------------------------------------------------------
// Weight Performance Summary
// ---------------------------------------------------------------------------
export function getWeightDrift(): Record<string, { current: number; default: number; drift: number }> {
  const drift: Record<string, { current: number; default: number; drift: number }> = {};

  for (const key of Object.keys(currentWeights) as (keyof FactorWeights)[]) {
    drift[key] = {
      current: currentWeights[key],
      default: DEFAULT_FACTOR_WEIGHTS[key],
      drift: currentWeights[key] - DEFAULT_FACTOR_WEIGHTS[key],
    };
  }

  return drift;
}
