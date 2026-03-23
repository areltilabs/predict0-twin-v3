// =============================================================================
// PREDICT0 TWIN v3 — Global Configuration
// Phase 1: Foundation
// =============================================================================
// All configurable constants live here. PAPER_MODE is ALWAYS true.
// =============================================================================

import type { FactorWeights } from "./types";

// ---------------------------------------------------------------------------
// SAFETY: Paper mode is HARD-CODED. This cannot be overridden at runtime.
// ---------------------------------------------------------------------------
export const PAPER_MODE = true as const;

// ---------------------------------------------------------------------------
// Default EdgeScore Factor Weights (Zer0 Advisor spec)
// These are the starting weights; adaptive learning may adjust them over time.
// ---------------------------------------------------------------------------
export const DEFAULT_FACTOR_WEIGHTS: FactorWeights = {
  V: 0.15,    // Volume Health
  L: 0.15,    // Liquidity Depth
  T: 0.15,    // Market Structure
  SW: 0.15,   // Smart Money Flow
  SC: 0.10,   // Manipulation Risk (applied as inverse penalty)
  D: 0.10,    // Creator/Platform Trust
  C: 0.10,    // Community/Sentiment
  TX: 0.10,   // Transaction Flow
};

// ---------------------------------------------------------------------------
// Risk Tier Thresholds
// ---------------------------------------------------------------------------
export const RISK_TIERS = {
  "BLUE-CHIP":    { min: 90, max: 100, maxBankrollPct: 0.05, recommendation: "AGGRESSIVE BUY" as const },
  "LOW-RISK":     { min: 75, max: 89,  maxBankrollPct: 0.03, recommendation: "BUY" as const },
  "MID-RISK":     { min: 60, max: 74,  maxBankrollPct: 0.02, recommendation: "MODERATE BUY" as const },
  "HIGH-RISK":    { min: 45, max: 59,  maxBankrollPct: 0.01, recommendation: "SMALL BUY" as const },
  "DANGER ZONE":  { min: 30, max: 44,  maxBankrollPct: 0,    recommendation: "WATCH ONLY" as const },
  "LIKELY TRAP":  { min: 0,  max: 29,  maxBankrollPct: 0,    recommendation: "AVOID" as const },
};

// ---------------------------------------------------------------------------
// Virtual Bankroll Defaults
// ---------------------------------------------------------------------------
export const INITIAL_BANKROLL = Number(process.env.INITIAL_BANKROLL) || 10_000;
export const DAILY_LOSS_LIMIT = Number(process.env.DAILY_LOSS_LIMIT) || 100;
export const MAX_POSITION_PCT = Number(process.env.MAX_POSITION_PCT) || 0.02;

// ---------------------------------------------------------------------------
// Simulation Turbine Config
// ---------------------------------------------------------------------------
export const SIMULATION_INTERVAL_HOURS = 4;       // Vercel Cron every 4 hours
export const MIN_WIN_RATE_THRESHOLD = 0.65;        // Only >65% win-rate passes to Live
export const MIN_EDGE_SCORE_FOR_LIVE = 65;         // EdgeScore must be >=65 for execution
export const MONTE_CARLO_SIMULATIONS = 1_000;      // Number of MC runs per strategy
export const MIN_SHARPE_RATIO = 0.5;               // Minimum Sharpe to pass orchestrator

// ---------------------------------------------------------------------------
// Live Turbine Config
// ---------------------------------------------------------------------------
export const LIVE_POLL_INTERVAL_SECONDS = 30;      // Every 30–60s
export const MAX_OPEN_POSITIONS = 20;              // Hard cap on concurrent positions

// ---------------------------------------------------------------------------
// API Endpoints
// ---------------------------------------------------------------------------
export const POLYMARKET_API_URL =
  process.env.POLYMARKET_API_URL || "https://clob.polymarket.com";
export const POLYMARKET_GAMMA_URL =
  process.env.POLYMARKET_GAMMA_URL || "https://gamma-api.polymarket.com";
export const KALSHI_API_URL =
  process.env.KALSHI_API_URL || "https://trading-api.kalshi.com/trade-api/v2";
export const COINGECKO_API_URL =
  process.env.COINGECKO_API_URL || "https://api.coingecko.com/api/v3";
export const BINANCE_API_URL =
  process.env.BINANCE_API_URL || "https://api.binance.com/api/v3";

// ---------------------------------------------------------------------------
// Cron Security
// ---------------------------------------------------------------------------
export const CRON_SECRET = process.env.CRON_SECRET || "";

// ---------------------------------------------------------------------------
// Learning Rate for Adaptive Weight Adjustment
// ---------------------------------------------------------------------------
export const LEARNING_RATE = 0.01;                 // Gradient-style step size
export const MAX_WEIGHT_DRIFT = 0.05;              // Max any weight can drift from default

// ---------------------------------------------------------------------------
// Disclaimers (appended to every EdgeScore output)
// ---------------------------------------------------------------------------
export const DISCLAIMERS: string[] = [
  "PREDICT0 is a PAPER-TRADING simulation only. No real money is at risk.",
  "EdgeScores are algorithmic estimates, not financial advice.",
  "Past simulated performance does not guarantee future results.",
  "Prediction markets carry inherent risk of total loss.",
  "Always do your own research before risking real capital.",
];
