// =============================================================================
// PREDICT0 TWIN v3 — Execution Agent (Live Turbine)
// Phase 4: Live Execution (PAPER-SIMULATION ONLY)
// =============================================================================
// The single Live Turbine agent. It:
// 1. Takes approved strategies from the Orchestrator
// 2. Validates each against the Risk Manager
// 3. Executes PAPER-ONLY mock fills (no real orders ever)
// 4. Manages open positions: updates PnL, checks stop-losses, takes profit
// 5. Feeds results back to the Learning module (bidirectional learning)
//
// SAFETY: This agent NEVER places real orders. PAPER_MODE is hard-coded true.
// There is NO signing logic, NO private keys, NO real execution path.
// =============================================================================

import type {
  AgentStrategy,
  PaperTrade,
  BotModelName,
} from "../../lib/types";
import {
  PAPER_MODE,
  MIN_EDGE_SCORE_FOR_LIVE,
} from "../../lib/config";
import {
  validateTrade,
  recordTradeOpen,
  recordTradeClose,
  getBankroll,
  resetDailyPnlIfNeeded,
  isPanicActive,
} from "../../lib/risk/riskManager";

// ---------------------------------------------------------------------------
// In-memory paper trade book (synced to Supabase via API routes)
// ---------------------------------------------------------------------------
let openTrades: PaperTrade[] = [];
let closedTrades: PaperTrade[] = [];

export function getOpenTrades(): PaperTrade[] {
  return [...openTrades];
}

export function getClosedTrades(): PaperTrade[] {
  return [...closedTrades];
}

export function getAllTrades(): PaperTrade[] {
  return [...openTrades, ...closedTrades];
}

// ---------------------------------------------------------------------------
// MOCK FILL: Simulate order execution with slight slippage
// ---------------------------------------------------------------------------
function mockFill(entryPrice: number): number {
  // Simulate 0.1–0.5% slippage
  const slippage = (Math.random() * 0.004 + 0.001) * (Math.random() > 0.5 ? 1 : -1);
  return Math.max(0.001, Math.min(0.999, entryPrice + slippage));
}

// ---------------------------------------------------------------------------
// EXECUTE A SINGLE STRATEGY (paper-only)
// ---------------------------------------------------------------------------
export function executePaperTrade(strategy: AgentStrategy): PaperTrade | null {
  // SAFETY CHECK: Paper mode must be on
  if (!PAPER_MODE) {
    console.error("[ExecutionAgent] CRITICAL: PAPER_MODE is off. Aborting.");
    return null;
  }

  // SAFETY CHECK: Panic button
  if (isPanicActive()) {
    console.warn("[ExecutionAgent] Panic stop active. Trade rejected.");
    return null;
  }

  // Reset daily PnL if it's a new day
  resetDailyPnlIfNeeded();

  // Check EdgeScore threshold
  if (strategy.edgeScoreSnapshot.edgeScore < MIN_EDGE_SCORE_FOR_LIVE) {
    console.warn(
      `[ExecutionAgent] EdgeScore ${strategy.edgeScoreSnapshot.edgeScore} < ${MIN_EDGE_SCORE_FOR_LIVE}. Skipping.`
    );
    return null;
  }

  // Check action plan is positive
  if (
    strategy.edgeScoreSnapshot.actionPlan.side === "HOLD" ||
    strategy.edgeScoreSnapshot.actionBias.recommendation === "AVOID" ||
    strategy.edgeScoreSnapshot.actionBias.recommendation === "WATCH ONLY"
  ) {
    console.warn("[ExecutionAgent] Action plan is HOLD/AVOID. Skipping.");
    return null;
  }

  // Validate against risk manager
  const bankroll = getBankroll();
  const sizeUsd = bankroll.totalBalance * strategy.edgeScoreSnapshot.actionBias.maxBankrollPct;
  const validation = validateTrade(
    sizeUsd,
    strategy.edgeScoreSnapshot.actionBias,
    openTrades.length
  );

  if (!validation.allowed) {
    console.warn(`[ExecutionAgent] Risk check failed: ${validation.reason}`);
    return null;
  }

  // Execute mock fill
  const fillPrice = mockFill(strategy.entryPrice);

  const trade: PaperTrade = {
    id: `trade-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    strategyId: strategy.id,
    marketId: strategy.marketId,
    platform: strategy.platform,
    side: strategy.side,
    entryPrice: fillPrice,
    currentPrice: fillPrice,
    sizeUsd,
    sizePct: strategy.edgeScoreSnapshot.actionBias.maxBankrollPct,
    pnl: 0,
    status: "open",
    openedAt: new Date().toISOString(),
    edgeScoreAtEntry: strategy.edgeScoreSnapshot.edgeScore,
    modelName: strategy.modelName as BotModelName,
  };

  // Record in risk manager
  recordTradeOpen(sizeUsd);
  openTrades.push(trade);

  console.log(
    `[ExecutionAgent] 📝 PAPER TRADE: ${trade.side} ${trade.marketId} @ ${fillPrice.toFixed(4)} | $${sizeUsd.toFixed(2)} | EdgeScore: ${trade.edgeScoreAtEntry}`
  );

  return trade;
}

// ---------------------------------------------------------------------------
// UPDATE OPEN POSITIONS: Check stop-loss and take-profit
// ---------------------------------------------------------------------------
export function updateOpenPositions(
  priceUpdates: Map<string, { yesPrice: number; noPrice: number }>
): { closed: PaperTrade[]; updated: PaperTrade[] } {
  const newlyClosed: PaperTrade[] = [];
  const stillOpen: PaperTrade[] = [];

  for (const trade of openTrades) {
    const prices = priceUpdates.get(trade.marketId);
    if (!prices) {
      stillOpen.push(trade);
      continue;
    }

    // Update current price
    const currentPrice = trade.side === "YES" ? prices.yesPrice : prices.noPrice;
    trade.currentPrice = currentPrice;

    // Calculate PnL: (currentPrice - entryPrice) * sizeUsd / entryPrice
    const priceChange = currentPrice - trade.entryPrice;
    trade.pnl = (priceChange / trade.entryPrice) * trade.sizeUsd;

    // Check stop-loss: if PnL exceeds -50% of position size, close
    const stopLossThreshold = -trade.sizeUsd * 0.5;
    if (trade.pnl <= stopLossThreshold) {
      trade.status = "stopped";
      trade.closedAt = new Date().toISOString();
      recordTradeClose(trade.pnl);
      newlyClosed.push(trade);
      closedTrades.push(trade);
      console.log(
        `[ExecutionAgent] 🛑 STOPPED: ${trade.marketId} | PnL: $${trade.pnl.toFixed(2)}`
      );
      continue;
    }

    // Check take-profit: if resolved at 1.0 (YES wins) or 0.0 (NO wins)
    if (
      (trade.side === "YES" && currentPrice >= 0.95) ||
      (trade.side === "NO" && currentPrice >= 0.95)
    ) {
      trade.status = "closed";
      trade.pnl = (0.95 - trade.entryPrice) / trade.entryPrice * trade.sizeUsd;
      trade.closedAt = new Date().toISOString();
      recordTradeClose(trade.pnl);
      newlyClosed.push(trade);
      closedTrades.push(trade);
      console.log(
        `[ExecutionAgent] ✅ TAKE PROFIT: ${trade.marketId} | PnL: $${trade.pnl.toFixed(2)}`
      );
      continue;
    }

    stillOpen.push(trade);
  }

  openTrades = stillOpen;
  return { closed: newlyClosed, updated: stillOpen };
}

// ---------------------------------------------------------------------------
// EXECUTE BATCH: Process all approved strategies from Orchestrator
// ---------------------------------------------------------------------------
export function executeBatch(
  approvedStrategies: AgentStrategy[]
): PaperTrade[] {
  const executedTrades: PaperTrade[] = [];

  for (const strategy of approvedStrategies) {
    const trade = executePaperTrade(strategy);
    if (trade) {
      executedTrades.push(trade);
    }
  }

  console.log(
    `[ExecutionAgent] Batch complete: ${executedTrades.length}/${approvedStrategies.length} executed`
  );

  return executedTrades;
}
