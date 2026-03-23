// =============================================================================
// PREDICT0 TWIN v3 — Strategy Hash Utility
// Phase 1: Foundation
// =============================================================================
// Generates SHA-256 hashes for strategy deduplication (redundancy check).
// Two strategies with the same normalized params produce the same hash.
// =============================================================================

import { createHash } from "crypto";

/**
 * Generate a deterministic strategy_hash from normalized strategy parameters.
 * Used by the Orchestrator to enforce zero redundancy across agents.
 *
 * @param marketId  - The market identifier
 * @param side      - "YES" or "NO"
 * @param modelName - One of the 9 BotModelName values
 * @param entryPrice - Rounded to 4 decimal places for normalization
 * @returns SHA-256 hex string
 */
export function generateStrategyHash(
  marketId: string,
  side: string,
  modelName: string,
  entryPrice: number
): string {
  // Normalize entry price to 4 decimal places to avoid floating-point dupes
  const normalizedPrice = entryPrice.toFixed(4);

  const payload = [
    marketId.toLowerCase().trim(),
    side.toUpperCase().trim(),
    modelName.trim(),
    normalizedPrice,
  ].join("|");

  return createHash("sha256").update(payload).digest("hex");
}

/**
 * Check if a strategy hash already exists in a set of known hashes.
 * Returns true if it's a duplicate (should be rejected).
 */
export function isDuplicateStrategy(
  hash: string,
  existingHashes: Set<string>
): boolean {
  return existingHashes.has(hash);
}
