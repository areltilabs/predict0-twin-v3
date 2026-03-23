// =============================================================================
// PREDICT0 TWIN v3 — Clamp Utility
// Phase 1: Foundation
// =============================================================================

/**
 * Clamp a number between min and max (inclusive).
 * Used extensively by EdgeScore engine to keep scores in [0, 100].
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
