// =============================================================================
// PREDICT0 TWIN v3 — Risk Manager
// Phase 1: Foundation (enforced in Phase 5)
// =============================================================================
// Enforces ALL safety rules from the PRD:
// - PAPER MODE always on (hard-coded)
// - Max 2% bankroll per trade
// - Daily loss limit $100
// - Panic button (immediate halt)
// - No private keys or real signing logic
// =============================================================================

import type { VirtualBankroll, PaperTrade, ActionBias } from "../types";
import {
  PAPER_MODE,
  INITIAL_BANKROLL,
  DAILY_LOSS_LIMIT,
  MAX_POSITION_PCT,
  MAX_OPEN_POSITIONS,
} from "../config";

// ---------------------------------------------------------------------------
// Virtual Bankroll State (in-memory, synced to Supabase)
// ---------------------------------------------------------------------------
let bankrollState: VirtualBankroll = {
  totalBalance: INITIAL_BANKROLL,
  initialBalance: INITIAL_BANKROLL,
  dailyPnl: 0,
  dailyLossLimit: DAILY_LOSS_LIMIT,
  openPositionCount: 0,
  totalTradeCount: 0,
  winCount: 0,
  lossCount: 0,
  isPanicStopped: false,
  lastResetDate: new Date().toISOString().split("T")[0],
};

/**
 * Get current bankroll state.
 */
export function getBankroll(): VirtualBankroll {
  return { ...bankrollState };
}

/**
 * Initialize bankroll (called on startup or reset).
 */
export function initializeBankroll(initial?: number): void {
  bankrollState = {
    totalBalance: initial ?? INITIAL_BANKROLL,
    initialBalance: initial ?? INITIAL_BANKROLL,
    dailyPnl: 0,
    dailyLossLimit: DAILY_LOSS_LIMIT,
    openPositionCount: 0,
    totalTradeCount: 0,
    winCount: 0,
    lossCount: 0,
    isPanicStopped: false,
    lastResetDate: new Date().toISOString().split("T")[0],
  };
}

// ---------------------------------------------------------------------------
// Daily PnL Reset (should be called at start of each day)
// ---------------------------------------------------------------------------
export function resetDailyPnlIfNeeded(): void {
  const today = new Date().toISOString().split("T")[0];
  if (bankrollState.lastResetDate !== today) {
    bankrollState.dailyPnl = 0;
    bankrollState.lastResetDate = today;
  }
}

// ---------------------------------------------------------------------------
// SAFETY CHECK: Can we place this trade?
// ---------------------------------------------------------------------------
export interface TradeValidation {
  allowed: boolean;
  reason: string;
}

/**
 * Validate whether a trade is allowed under all risk rules.
 * Returns { allowed: true } or { allowed: false, reason: "..." }
 */
export function validateTrade(
  sizeUsd: number,
  actionBias: ActionBias,
  openPositions: number
): TradeValidation {
  // RULE 0: Paper mode is ALWAYS on
  if (!PAPER_MODE) {
    // This should NEVER happen — PAPER_MODE is a const true
    return { allowed: false, reason: "SAFETY: PAPER_MODE is disabled (this should never happen)." };
  }

  // RULE 1: Panic button engaged
  if (bankrollState.isPanicStopped) {
    return { allowed: false, reason: "PANIC STOP is active. All trading halted." };
  }

  // RULE 2: Daily loss limit ($100)
  if (bankrollState.dailyPnl <= -DAILY_LOSS_LIMIT) {
    return {
      allowed: false,
      reason: `Daily loss limit reached ($${DAILY_LOSS_LIMIT}). PnL today: $${bankrollState.dailyPnl.toFixed(2)}.`,
    };
  }

  // RULE 3: Max 2% bankroll per trade
  const maxSize = bankrollState.totalBalance * MAX_POSITION_PCT;
  if (sizeUsd > maxSize) {
    return {
      allowed: false,
      reason: `Position size $${sizeUsd.toFixed(2)} exceeds max $${maxSize.toFixed(2)} (${MAX_POSITION_PCT * 100}% of $${bankrollState.totalBalance.toFixed(2)}).`,
    };
  }

  // RULE 4: Max open positions
  if (openPositions >= MAX_OPEN_POSITIONS) {
    return {
      allowed: false,
      reason: `Max open positions (${MAX_OPEN_POSITIONS}) reached.`,
    };
  }

  // RULE 5: Tier-based restrictions
  if (actionBias.recommendation === "AVOID") {
    return { allowed: false, reason: `Tier ${actionBias.tier} — recommendation is AVOID.` };
  }

  if (actionBias.recommendation === "WATCH ONLY") {
    return { allowed: false, reason: `Tier ${actionBias.tier} — recommendation is WATCH ONLY.` };
  }

  // RULE 6: Ensure size doesn't exceed tier's max bankroll %
  const tierMaxSize = bankrollState.totalBalance * actionBias.maxBankrollPct;
  if (sizeUsd > tierMaxSize) {
    return {
      allowed: false,
      reason: `Size $${sizeUsd.toFixed(2)} exceeds tier max $${tierMaxSize.toFixed(2)} for ${actionBias.tier}.`,
    };
  }

  return { allowed: true, reason: "Trade passes all risk checks." };
}

// ---------------------------------------------------------------------------
// Trade Execution (paper only — updates virtual bankroll)
// ---------------------------------------------------------------------------
export function recordTradeOpen(sizeUsd: number): void {
  bankrollState.totalBalance -= sizeUsd;
  bankrollState.openPositionCount += 1;
  bankrollState.totalTradeCount += 1;
}

export function recordTradeClose(pnl: number): void {
  bankrollState.totalBalance += pnl;
  bankrollState.dailyPnl += pnl;
  bankrollState.openPositionCount = Math.max(0, bankrollState.openPositionCount - 1);

  if (pnl > 0) {
    bankrollState.winCount += 1;
  } else {
    bankrollState.lossCount += 1;
  }
}

// ---------------------------------------------------------------------------
// PANIC BUTTON
// ---------------------------------------------------------------------------
export function activatePanic(): void {
  bankrollState.isPanicStopped = true;
}

export function deactivatePanic(): void {
  bankrollState.isPanicStopped = false;
}

export function isPanicActive(): boolean {
  return bankrollState.isPanicStopped;
}

// ---------------------------------------------------------------------------
// Bankroll Statistics
// ---------------------------------------------------------------------------
export function getWinRate(): number {
  const total = bankrollState.winCount + bankrollState.lossCount;
  return total > 0 ? bankrollState.winCount / total : 0;
}

export function getTotalReturn(): number {
  return bankrollState.totalBalance - bankrollState.initialBalance;
}

export function getReturnPct(): number {
  return bankrollState.initialBalance > 0
    ? ((bankrollState.totalBalance - bankrollState.initialBalance) / bankrollState.initialBalance) * 100
    : 0;
}
