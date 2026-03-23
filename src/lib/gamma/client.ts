// =============================================================================
// PREDICT0 TWIN v3 — Gamma API + Binance/CoinGecko Momentum Client
// Phase 1: Foundation
// =============================================================================
// Fetches supplemental data for momentum signals: crypto prices, volume changes.
// Used by MomentumAgent and research pipelines.
// =============================================================================

import { COINGECKO_API_URL, BINANCE_API_URL } from "../config";

// ---------------------------------------------------------------------------
// CoinGecko: Simple price + 24h change
// ---------------------------------------------------------------------------
export interface CryptoPrice {
  id: string;
  symbol: string;
  current_price: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  total_volume: number;
  market_cap: number;
}

export async function fetchCryptoPrices(
  ids: string[] = ["bitcoin", "ethereum", "solana", "polygon-ecosystem-token"]
): Promise<CryptoPrice[]> {
  try {
    const params = new URLSearchParams({
      vs_currency: "usd",
      ids: ids.join(","),
      order: "market_cap_desc",
      sparkline: "false",
    });

    const response = await fetch(
      `${COINGECKO_API_URL}/coins/markets?${params}`,
      { next: { revalidate: 300 } }
    );

    if (!response.ok) {
      console.warn(`[PREDICT0] CoinGecko returned ${response.status}`);
      return getMockCryptoPrices();
    }

    return await response.json();
  } catch {
    return getMockCryptoPrices();
  }
}

// ---------------------------------------------------------------------------
// Binance: Kline data for momentum (5min / 15min candles)
// ---------------------------------------------------------------------------
export interface BinanceKline {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closeTime: number;
}

export async function fetchBinanceKlines(
  symbol: string = "BTCUSDT",
  interval: string = "5m",
  limit: number = 100
): Promise<BinanceKline[]> {
  try {
    const params = new URLSearchParams({
      symbol,
      interval,
      limit: limit.toString(),
    });

    const response = await fetch(
      `${BINANCE_API_URL}/klines?${params}`,
      { next: { revalidate: 60 } }
    );

    if (!response.ok) {
      return getMockKlines();
    }

    const raw: unknown[][] = await response.json();
    return raw.map((k) => ({
      openTime: k[0] as number,
      open: parseFloat(k[1] as string),
      high: parseFloat(k[2] as string),
      low: parseFloat(k[3] as string),
      close: parseFloat(k[4] as string),
      volume: parseFloat(k[5] as string),
      closeTime: k[6] as number,
    }));
  } catch {
    return getMockKlines();
  }
}

// ---------------------------------------------------------------------------
// Momentum Helpers
// ---------------------------------------------------------------------------
export function computeMomentumSignal(klines: BinanceKline[]): {
  direction: "bullish" | "bearish" | "neutral";
  strength: number; // 0–100
  shortTermMA: number;
  longTermMA: number;
} {
  if (klines.length < 20) {
    return { direction: "neutral", strength: 50, shortTermMA: 0, longTermMA: 0 };
  }

  // 5-period vs 15-period simple moving average
  const shortPeriod = 5;
  const longPeriod = 15;

  const recent = klines.slice(-longPeriod);
  const shortTermMA =
    recent.slice(-shortPeriod).reduce((sum, k) => sum + k.close, 0) / shortPeriod;
  const longTermMA = recent.reduce((sum, k) => sum + k.close, 0) / longPeriod;

  const diff = (shortTermMA - longTermMA) / longTermMA;

  let direction: "bullish" | "bearish" | "neutral" = "neutral";
  let strength = 50;

  if (diff > 0.005) {
    direction = "bullish";
    strength = Math.min(50 + diff * 5000, 100);
  } else if (diff < -0.005) {
    direction = "bearish";
    strength = Math.max(50 + diff * 5000, 0);
  }

  return { direction, strength, shortTermMA, longTermMA };
}

// ---------------------------------------------------------------------------
// Mock Data
// ---------------------------------------------------------------------------
function getMockCryptoPrices(): CryptoPrice[] {
  return [
    {
      id: "bitcoin",
      symbol: "btc",
      current_price: 87_500,
      price_change_24h: 1_250,
      price_change_percentage_24h: 1.45,
      total_volume: 32_000_000_000,
      market_cap: 1_720_000_000_000,
    },
    {
      id: "ethereum",
      symbol: "eth",
      current_price: 3_850,
      price_change_24h: -45,
      price_change_percentage_24h: -1.15,
      total_volume: 15_000_000_000,
      market_cap: 462_000_000_000,
    },
  ];
}

function getMockKlines(): BinanceKline[] {
  const now = Date.now();
  return Array.from({ length: 20 }, (_, i) => ({
    openTime: now - (20 - i) * 5 * 60 * 1000,
    open: 87_000 + Math.random() * 1000,
    high: 87_500 + Math.random() * 800,
    low: 86_800 + Math.random() * 500,
    close: 87_200 + Math.random() * 600,
    volume: 50 + Math.random() * 100,
    closeTime: now - (19 - i) * 5 * 60 * 1000,
  }));
}
