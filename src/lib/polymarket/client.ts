// =============================================================================
// PREDICT0 TWIN v3 — Polymarket Client (Read-Only + Mocks)
// Phase 1: Foundation
// =============================================================================
// Fetches market data from Polymarket Gamma API. No signing, no private keys.
// Falls back to mock data when API is unavailable (paper-mode development).
// =============================================================================

import type { MarketData } from "../types";
import { POLYMARKET_GAMMA_URL } from "../config";

// ---------------------------------------------------------------------------
// Gamma API Types (subset of what Gamma returns)
// ---------------------------------------------------------------------------
interface GammaMarket {
  id: string;
  question: string;
  slug: string;
  active: boolean;
  closed: boolean;
  category: string;
  end_date_iso: string;
  volume: string;
  volume_num: number;
  liquidity: string;
  liquidity_num: number;
  outcomes: string;
  outcomePrices: string;
  volume24hr: number;
}

// ---------------------------------------------------------------------------
// Fetch active markets from Gamma API
// ---------------------------------------------------------------------------
export async function fetchPolymarketMarkets(
  limit: number = 50,
  offset: number = 0,
  active: boolean = true
): Promise<MarketData[]> {
  try {
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
      active: active.toString(),
      closed: "false",
    });

    const response = await fetch(`${POLYMARKET_GAMMA_URL}/markets?${params}`, {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 120 }, // Cache for 2 minutes
    });

    if (!response.ok) {
      console.warn(`[PREDICT0] Gamma API returned ${response.status}, using mocks`);
      return getMockMarkets();
    }

    const data: GammaMarket[] = await response.json();
    return data.map(normalizeGammaMarket);
  } catch (error) {
    console.warn("[PREDICT0] Gamma API unreachable, using mock data:", error);
    return getMockMarkets();
  }
}

// ---------------------------------------------------------------------------
// Fetch single market by ID
// ---------------------------------------------------------------------------
export async function fetchPolymarketMarket(
  marketId: string
): Promise<MarketData | null> {
  try {
    const response = await fetch(`${POLYMARKET_GAMMA_URL}/markets/${marketId}`, {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) return null;

    const data: GammaMarket = await response.json();
    return normalizeGammaMarket(data);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Normalize Gamma response to our MarketData type
// ---------------------------------------------------------------------------
function normalizeGammaMarket(g: GammaMarket): MarketData {
  // outcomePrices comes as JSON string: '["0.65","0.35"]'
  let yesPrice = 0.5;
  let noPrice = 0.5;

  try {
    const prices: string[] = JSON.parse(g.outcomePrices || "[]");
    if (prices.length >= 2) {
      yesPrice = parseFloat(prices[0]) || 0.5;
      noPrice = parseFloat(prices[1]) || 0.5;
    }
  } catch {
    // Default to 50/50 if parsing fails
  }

  return {
    id: g.id,
    question: g.question,
    platform: "polymarket",
    yesPrice,
    noPrice,
    volume24h: g.volume24hr || 0,
    totalVolume: g.volume_num || parseFloat(g.volume) || 0,
    liquidity: g.liquidity_num || parseFloat(g.liquidity) || 0,
    endDate: g.end_date_iso || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    category: g.category || "uncategorized",
    slug: g.slug || "",
    active: g.active && !g.closed,
  };
}

// ---------------------------------------------------------------------------
// Mock Markets (for paper-mode development and testing)
// ---------------------------------------------------------------------------
export function getMockMarkets(): MarketData[] {
  return [
    {
      id: "mock-poly-001",
      question: "Will Bitcoin exceed $150,000 by June 2026?",
      platform: "polymarket",
      yesPrice: 0.32,
      noPrice: 0.68,
      volume24h: 125_000,
      totalVolume: 4_500_000,
      liquidity: 85_000,
      endDate: "2026-06-30T23:59:59Z",
      category: "crypto",
      slug: "btc-150k-june-2026",
      active: true,
    },
    {
      id: "mock-poly-002",
      question: "Will the Fed cut rates in Q2 2026?",
      platform: "polymarket",
      yesPrice: 0.58,
      noPrice: 0.42,
      volume24h: 89_000,
      totalVolume: 2_100_000,
      liquidity: 62_000,
      endDate: "2026-06-30T23:59:59Z",
      category: "economics",
      slug: "fed-rate-cut-q2-2026",
      active: true,
    },
    {
      id: "mock-poly-003",
      question: "Will a Marvel movie gross $1B worldwide in 2026?",
      platform: "polymarket",
      yesPrice: 0.71,
      noPrice: 0.29,
      volume24h: 45_000,
      totalVolume: 890_000,
      liquidity: 32_000,
      endDate: "2026-12-31T23:59:59Z",
      category: "entertainment",
      slug: "marvel-1b-2026",
      active: true,
    },
    {
      id: "mock-poly-004",
      question: "Will Ethereum flip Bitcoin in market cap by 2026?",
      platform: "polymarket",
      yesPrice: 0.08,
      noPrice: 0.92,
      volume24h: 210_000,
      totalVolume: 6_200_000,
      liquidity: 150_000,
      endDate: "2026-12-31T23:59:59Z",
      category: "crypto",
      slug: "eth-flip-btc-2026",
      active: true,
    },
    {
      id: "mock-poly-005",
      question: "Will US GDP growth exceed 3% in Q1 2026?",
      platform: "polymarket",
      yesPrice: 0.45,
      noPrice: 0.55,
      volume24h: 15_000,
      totalVolume: 320_000,
      liquidity: 18_000,
      endDate: "2026-04-30T23:59:59Z",
      category: "economics",
      slug: "us-gdp-3pct-q1-2026",
      active: true,
    },
    {
      id: "mock-poly-006",
      question: "Will SpaceX Starship reach orbit by April 2026?",
      platform: "polymarket",
      yesPrice: 0.82,
      noPrice: 0.18,
      volume24h: 67_000,
      totalVolume: 1_800_000,
      liquidity: 45_000,
      endDate: "2026-04-30T23:59:59Z",
      category: "science",
      slug: "spacex-orbit-april-2026",
      active: true,
    },
    {
      id: "mock-poly-007",
      question: "Will TikTok be banned in the US by July 2026?",
      platform: "polymarket",
      yesPrice: 0.22,
      noPrice: 0.78,
      volume24h: 340_000,
      totalVolume: 12_500_000,
      liquidity: 280_000,
      endDate: "2026-07-01T23:59:59Z",
      category: "politics",
      slug: "tiktok-ban-july-2026",
      active: true,
    },
    {
      id: "mock-poly-008",
      question: "Will there be a US government shutdown in Q2 2026?",
      platform: "polymarket",
      yesPrice: 0.38,
      noPrice: 0.62,
      volume24h: 52_000,
      totalVolume: 980_000,
      liquidity: 41_000,
      endDate: "2026-06-30T23:59:59Z",
      category: "politics",
      slug: "govt-shutdown-q2-2026",
      active: true,
    },
  ];
}
