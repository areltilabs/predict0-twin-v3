// =============================================================================
// PREDICT0 TWIN v3 — Core Type Definitions
// Phase 1: Foundation
// =============================================================================
// Every type used across the entire system is defined here. No implicit `any`.
// =============================================================================

// ---------------------------------------------------------------------------
// 1. EdgeScore Sub-Scores (the 8 factors from the Zer0 Advisor intelligence)
// ---------------------------------------------------------------------------
export interface EdgeScoreFactors {
  /** Volume Health: authenticity, acceleration, organic bet growth (weight: 0.15) */
  V_score: number;
  /** Liquidity Depth: order-book depth, slippage at implied price (weight: 0.15) */
  L_score: number;
  /** Market Structure: resolution certainty, time-to-expiry, correlated events (weight: 0.15) */
  T_score: number;
  /** Smart Money Flow: high-win-rate wallets entering/exiting (weight: 0.15) */
  SW_score: number;
  /** Manipulation Risk: whale bets, wash-trading, spoofing — INVERSE (weight: 0.10) */
  SC_score: number;
  /** Creator/Platform Trust: resolution history, LP trust (weight: 0.10) */
  D_score: number;
  /** Community/Sentiment: X buzz, Discord, Google Trends, news spikes (weight: 0.10) */
  C_score: number;
  /** Transaction Flow: unique bettors, bot ratio, unusual patterns (weight: 0.10) */
  TX_score: number;
}

// ---------------------------------------------------------------------------
// 2. Risk Tiers & Action Bias
// ---------------------------------------------------------------------------
export type RiskTier =
  | "BLUE-CHIP"      // 90–100 → Aggressive size (5% bankroll)
  | "LOW-RISK"       // 75–89  → Strong edge – 3% size
  | "MID-RISK"       // 60–74  → Balanced – 2% size, monitor
  | "HIGH-RISK"      // 45–59  → Degen size only (1%)
  | "DANGER ZONE"    // 30–44  → Watch only, avoid new size
  | "LIKELY TRAP";   // 0–29   → Avoid / exit immediately

export interface ActionBias {
  tier: RiskTier;
  maxBankrollPct: number; // e.g. 0.05 for 5%
  recommendation: "AGGRESSIVE BUY" | "BUY" | "MODERATE BUY" | "SMALL BUY" | "WATCH ONLY" | "AVOID";
}

// ---------------------------------------------------------------------------
// 3. Advisor Notes (Zer0-style)
// ---------------------------------------------------------------------------
export interface Zer0AdvisorNote {
  trigger: string;       // e.g. "V_score < 30"
  severity: "INFO" | "WARNING" | "CRITICAL";
  message: string;       // e.g. "Volume appears artificial or wash-traded."
}

// ---------------------------------------------------------------------------
// 4. Action Plan Schema
// ---------------------------------------------------------------------------
export interface ActionPlanSchema {
  side: "YES" | "NO" | "HOLD";
  entryPrice: number;     // implied probability entry point
  targetPrice: number;    // take-profit implied probability
  stopLoss: number;       // stop-loss implied probability
  sizeUsd: number;        // dollar amount to risk
  sizePct: number;        // percent of bankroll
  timeHorizon: string;    // e.g. "24h", "7d"
  rationale: string;      // one-liner justification
}

// ---------------------------------------------------------------------------
// 5. Full EdgeScore Output (the complete PREDICT0EdgeScoreOutput)
// ---------------------------------------------------------------------------
export interface PREDICT0EdgeScoreOutput {
  marketId: string;
  marketQuestion: string;
  platform: "polymarket" | "kalshi";
  edgeScore: number;           // 0–100 clamped
  factors: EdgeScoreFactors;
  riskTier: RiskTier;
  actionBias: ActionBias;
  actionPlan: ActionPlanSchema;
  advisorNotes: Zer0AdvisorNote[];
  redFlagNotes: string[];
  confidence: number;          // 0–1 model self-confidence
  dataLagMinutes: number;      // staleness of underlying data
  disclaimers: string[];       // legal/safety disclaimers
  timestamp: string;           // ISO 8601
}

// ---------------------------------------------------------------------------
// 6. Market Data (Polymarket / Kalshi unified)
// ---------------------------------------------------------------------------
export interface MarketData {
  id: string;
  question: string;
  platform: "polymarket" | "kalshi";
  yesPrice: number;            // 0–1 implied probability
  noPrice: number;
  volume24h: number;
  totalVolume: number;
  liquidity: number;
  endDate: string;             // ISO 8601
  category: string;
  slug: string;
  active: boolean;
  // Order book snapshot (if available)
  orderBook?: {
    bids: Array<{ price: number; size: number }>;
    asks: Array<{ price: number; size: number }>;
  };
}

// ---------------------------------------------------------------------------
// 7. Agent System Types
// ---------------------------------------------------------------------------
export type SimulationAgentName =
  | "ArbitrageAgent"
  | "MomentumAgent"
  | "CopyWhaleAgent"
  | "NewMarketAgent"
  | "ResearchAgent"
  | "LongshotEventAgent";

export type LiveAgentName = "ExecutionAgent";

export type AgentName = SimulationAgentName | LiveAgentName;

export interface AgentStrategy {
  id: string;
  agentName: AgentName;
  strategyHash: string;         // SHA-256 of normalized strategy params → dedup
  marketId: string;
  platform: "polymarket" | "kalshi";
  side: "YES" | "NO";
  entryPrice: number;
  confidence: number;           // 0–1
  expectedEdge: number;         // expected value
  winRate: number;              // estimated win rate 0–1
  modelName: BotModelName;      // which of the 9 winning models produced this
  edgeScoreSnapshot: PREDICT0EdgeScoreOutput;
  createdAt: string;
  status: "pending" | "approved" | "rejected" | "executed" | "expired";
}

// ---------------------------------------------------------------------------
// 8. The 9 Winning Bot Models
// ---------------------------------------------------------------------------
export type BotModelName =
  | "SumToOneArbitrage"
  | "TemporalLatencyArbitrage"
  | "DipCheapSideMomentum"
  | "CopyTradingSmartMoney"
  | "ReverseConsensus"
  | "MarketMakingLiquidityFarming"
  | "InformationLogicalArbitrage"
  | "LongshotLowProbHunter"
  | "StructuredEventModels";

// ---------------------------------------------------------------------------
// 9. Trade / Position Types
// ---------------------------------------------------------------------------
export interface PaperTrade {
  id: string;
  strategyId: string;
  marketId: string;
  platform: "polymarket" | "kalshi";
  side: "YES" | "NO";
  entryPrice: number;
  currentPrice: number;
  sizeUsd: number;
  sizePct: number;
  pnl: number;
  status: "open" | "closed" | "stopped";
  openedAt: string;
  closedAt?: string;
  edgeScoreAtEntry: number;
  modelName: BotModelName;
}

export interface VirtualBankroll {
  totalBalance: number;
  initialBalance: number;
  dailyPnl: number;
  dailyLossLimit: number;
  openPositionCount: number;
  totalTradeCount: number;
  winCount: number;
  lossCount: number;
  isPanicStopped: boolean;
  lastResetDate: string;        // YYYY-MM-DD for daily PnL reset
}

// ---------------------------------------------------------------------------
// 10. Supabase Table Row Types
// ---------------------------------------------------------------------------
export interface DBPosition {
  id: string;
  market_id: string;
  platform: string;
  side: string;
  entry_price: number;
  current_price: number;
  size_usd: number;
  size_pct: number;
  pnl: number;
  status: string;
  opened_at: string;
  closed_at: string | null;
  edge_score_at_entry: number;
  model_name: string;
  strategy_id: string;
}

export interface DBSimulationStrategy {
  id: string;
  agent_name: string;
  strategy_hash: string;
  market_id: string;
  platform: string;
  side: string;
  entry_price: number;
  confidence: number;
  expected_edge: number;
  win_rate: number;
  model_name: string;
  edge_score_snapshot: object;
  status: string;
  created_at: string;
}

export interface DBAgentLog {
  id: string;
  agent_name: string;
  action: string;
  details: object;
  created_at: string;
}

export interface DBCopiedTrader {
  id: string;
  wallet_address: string;
  platform: string;
  pnl_30d: number;
  win_rate: number;
  trade_count: number;
  last_updated: string;
}

// ---------------------------------------------------------------------------
// 11. Adaptive Learning Types
// ---------------------------------------------------------------------------
export interface FactorWeights {
  V: number;
  L: number;
  T: number;
  SW: number;
  SC: number;
  D: number;
  C: number;
  TX: number;
}

export interface LearningUpdate {
  tradeId: string;
  outcome: "win" | "loss";
  edgeScoreAtEntry: number;
  factorsAtEntry: EdgeScoreFactors;
  pnl: number;
  gradientAdjustments: Partial<FactorWeights>;
}

// ---------------------------------------------------------------------------
// 12. Orchestrator Types
// ---------------------------------------------------------------------------
export interface MonteCarloResult {
  strategyId: string;
  simulatedWinRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  passed: boolean; // true if win rate > 65%
}

export interface OrchestratorDecision {
  approvedStrategies: AgentStrategy[];
  rejectedStrategies: AgentStrategy[];
  totalSimulated: number;
  passRate: number;
  timestamp: string;
}
