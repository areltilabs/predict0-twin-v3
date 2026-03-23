// =============================================================================
// PREDICT0 TWIN v3 — Supabase Client
// Phase 1: Foundation
// =============================================================================
// Provides both browser-safe (anon) and server-side (service role) clients.
// Tables: positions, live_trades, simulation_strategies, agent_logs, copied_traders
// =============================================================================

import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ---------------------------------------------------------------------------
// Browser-safe client (uses anon key, respects RLS)
// ---------------------------------------------------------------------------
let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "[PREDICT0] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  browserClient = createClient(url, anonKey);
  return browserClient;
}

// ---------------------------------------------------------------------------
// Server-side client (uses service role key, bypasses RLS)
// Only use in API routes and cron jobs — never expose to the browser.
// ---------------------------------------------------------------------------
let serverClient: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient {
  if (serverClient) return serverClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "[PREDICT0] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  serverClient = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  return serverClient;
}

// ---------------------------------------------------------------------------
// SQL migration for all 5 tables (run once via Supabase SQL editor)
// ---------------------------------------------------------------------------
export const MIGRATION_SQL = `
-- ==========================================================================
-- PREDICT0 TWIN v3 — Database Schema
-- ==========================================================================

-- 1. positions: Virtual paper-trade positions
CREATE TABLE IF NOT EXISTS positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('polymarket', 'kalshi')),
  side TEXT NOT NULL CHECK (side IN ('YES', 'NO')),
  entry_price NUMERIC(10, 6) NOT NULL,
  current_price NUMERIC(10, 6) NOT NULL DEFAULT 0,
  size_usd NUMERIC(12, 2) NOT NULL,
  size_pct NUMERIC(6, 4) NOT NULL,
  pnl NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'stopped')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  edge_score_at_entry NUMERIC(5, 2) NOT NULL,
  model_name TEXT NOT NULL,
  strategy_id TEXT NOT NULL
);

-- 2. simulation_strategies: Strategies proposed by Simulation Turbine agents
CREATE TABLE IF NOT EXISTS simulation_strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL,
  strategy_hash TEXT NOT NULL UNIQUE,
  market_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('polymarket', 'kalshi')),
  side TEXT NOT NULL CHECK (side IN ('YES', 'NO')),
  entry_price NUMERIC(10, 6) NOT NULL,
  confidence NUMERIC(4, 3) NOT NULL,
  expected_edge NUMERIC(8, 4) NOT NULL,
  win_rate NUMERIC(4, 3) NOT NULL,
  model_name TEXT NOT NULL,
  edge_score_snapshot JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'executed', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. agent_logs: Audit trail for every agent action
CREATE TABLE IF NOT EXISTS agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. copied_traders: Smart-money wallets tracked by CopyWhaleAgent
CREATE TABLE IF NOT EXISTS copied_traders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL,
  pnl_30d NUMERIC(12, 2) NOT NULL DEFAULT 0,
  win_rate NUMERIC(4, 3) NOT NULL DEFAULT 0,
  trade_count INTEGER NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. live_trades: Executed paper trades (from Live Turbine)
CREATE TABLE IF NOT EXISTS live_trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id TEXT NOT NULL,
  market_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  side TEXT NOT NULL,
  entry_price NUMERIC(10, 6) NOT NULL,
  fill_price NUMERIC(10, 6) NOT NULL,
  size_usd NUMERIC(12, 2) NOT NULL,
  pnl NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  model_name TEXT NOT NULL,
  edge_score_at_entry NUMERIC(5, 2) NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_positions_status ON positions(status);
CREATE INDEX IF NOT EXISTS idx_positions_market ON positions(market_id);
CREATE INDEX IF NOT EXISTS idx_strategies_status ON simulation_strategies(status);
CREATE INDEX IF NOT EXISTS idx_strategies_hash ON simulation_strategies(strategy_hash);
CREATE INDEX IF NOT EXISTS idx_agent_logs_name ON agent_logs(agent_name);
CREATE INDEX IF NOT EXISTS idx_live_trades_status ON live_trades(status);
`;
