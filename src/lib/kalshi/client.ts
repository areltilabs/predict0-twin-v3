// =============================================================================
// PREDICT0 TWIN v3 — Kalshi Client (Read-Only + Mocks)
// Phase 1: Foundation
// =============================================================================
// Fetches market data from Kalshi REST API. Read-only, no trading.
// Falls back to mock data when API is unavailable.
// =============================================================================

import type { MarketData } from "../types";
import { KALSHI_API_URL } from "../config";

// ---------------------------------------------------------------------------
// Kalshi API Types (subset)
// ---------------------------------------------------------------------------
interface KalshiMarket {
  ticker: string;
  title: string;
  category: string;
  status: string;
  close_time: string;
  yes_bid: number;
  yes_ask: number;
  no_bid: number;
  no_ask: number;
  volume: number;
  volume_24h: number;
  liquidity: number;
  open_interest: number;
}

interface KalshiMarketsResponse {
  markets: KalshiMarket[];
  cursor: string;
}

// ---------------------------------------------------------------------------
// Fetch active markets from Kalshi
// ---------------------------------------------------------------------------
export async function fetchKalshiMarkets(
  limit: number = 50
): Promise<MarketData[]> {
  try {
    const params = new URLSearchParams({
      limit: limit.toString(),
      status: "open",
    });

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Add API key if available
    const apiKey = process.env.KALSHI_API_KEY;
    if (apiKey && apiKey !== "your-kalshi-api-key") {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const response = await fetch(`${KALSHI_API_URL}/markets?${params}`, {
      headers,
      next: { revalidate: 120 },
    });

    if (!response.ok) {
      console.warn(`[PREDICT0] Kalshi API returned ${response.status}, using mocks`);
      return getKalshiMockMarkets();
    }

    const data: KalshiMarketsResponse = await response.json();
    return data.markets.map(normalizeKalshiMarket);
  } catch (error) {
    console.warn("[PREDICT0] Kalshi API unreachable, using mock data:", error);
    return getKalshiMockMarkets();
  }
}

// ---------------------------------------------------------------------------
// Normalize Kalshi response to our MarketData type
// ---------------------------------------------------------------------------
function normalizeKalshiMarket(k: KalshiMarket): MarketData {
  // Kalshi prices are in cents (0-100), convert to 0-1
  const yesPrice = ((k.yes_bid + k.yes_ask) / 2) / 100;
  const noPrice = ((k.no_bid + k.no_ask) / 2) / 100;

  return {
    id: k.ticker,
    question: k.title,
    platform: "kalshi",
    yesPrice: yesPrice || 0.5,
    noPrice: noPrice || 0.5,
    volume24h: k.volume_24h || 0,
    totalVolume: k.volume || 0,
    liquidity: k.liquidity || k.open_interest || 0,
    endDate: k.close_time || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    category: k.category || "uncategorized",
    slug: k.ticker.toLowerCase(),
    active: k.status === "open",
  };
}

// ---------------------------------------------------------------------------
// Mock Kalshi Markets
// ---------------------------------------------------------------------------
export function getKalshiMockMarkets(): MarketData[] {
  return [
    {
      id: "mock-kalshi-001",
      question: "Will US CPI exceed 3.5% in March 2026?",
      platform: "kalshi",
      yesPrice: 0.28,
      noPrice: 0.72,
      volume24h: 35_000,
      totalVolume: 780_000,
      liquidity: 42_000,
      endDate: "2026-04-10T12:00:00Z",
      category: "economics",
      slug: "cpi-3.5-march-2026",
      active: true,
    },
    {
      id: "mock-kalshi-002",
      question: "Will unemployment fall below 3.5% by Q2 2026?",
      platform: "kalshi",
      yesPrice: 0.42,
      noPrice: 0.58,
      volume24h: 22_000,
      totalVolume: 450_000,
      liquidity: 28_000,
      endDate: "2026-06-30T23:59:59Z",
      category: "economics",
      slug: "unemployment-below-3.5-q2-2026",
      active: true,
    },
    {
      id: "mock-kalshi-003",
      question: "Will the S&P 500 close above 6000 on March 31?",
      platform: "kalshi",
      yesPrice: 0.65,
      noPrice: 0.35,
      volume24h: 98_000,
      totalVolume: 2_300_000,
      liquidity: 120_000,
      endDate: "2026-03-31T20:00:00Z",
      category: "economics",
      slug: "sp500-6000-march-31",
      active: true,
    },
    {
      id: "mock-kalshi-004",
      question: "Will there be a Category 5 hurricane in the Atlantic in 2026?",
      platform: "kalshi",
      yesPrice: 0.55,
      noPrice: 0.45,
      volume24h: 8_000,
      totalVolume: 120_000,
      liquidity: 15_000,
      endDate: "2026-11-30T23:59:59Z",
      category: "science",
      slug: "cat5-hurricane-2026",
      active: true,
    },
  ];
}
