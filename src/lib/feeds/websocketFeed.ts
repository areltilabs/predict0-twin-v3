// =============================================================================
// PREDICT0 TWIN v3 — WebSocket Price Feed (Lowest Latency)
// =============================================================================
// Connects to Polymarket CLOB WebSocket for real-time price updates.
// Eliminates polling latency — prices stream directly to the Live Turbine.
//
// Architecture:
// - WS connection to Polymarket CLOB for subscribed markets
// - Price updates feed directly into position management
// - Auto-reconnect with exponential backoff
// - Heartbeat monitoring
// =============================================================================

import type { MarketData } from "../types";

export type PriceCallback = (
  marketId: string,
  yesPrice: number,
  noPrice: number,
  timestamp: number
) => void;

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "reconnecting";

interface WSMessage {
  type: string;
  market?: string;
  price?: number;
  side?: string;
  size?: number;
  timestamp?: number;
}

// ---------------------------------------------------------------------------
// WebSocket Price Feed
// ---------------------------------------------------------------------------
export class WebSocketPriceFeed {
  private ws: WebSocket | null = null;
  private url: string;
  private subscribedMarkets: Set<string> = new Set();
  private callbacks: PriceCallback[] = [];
  private status: ConnectionStatus = "disconnected";
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private lastPriceMap: Map<string, { yesPrice: number; noPrice: number }> = new Map();

  constructor(url?: string) {
    this.url = url || process.env.POLYMARKET_WS_URL || "wss://ws-subscriptions-clob.polymarket.com/ws/market";
  }

  /**
   * Get current connection status
   */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Get latest prices for all subscribed markets
   */
  getLatestPrices(): Map<string, { yesPrice: number; noPrice: number }> {
    return new Map(this.lastPriceMap);
  }

  /**
   * Register a callback for price updates
   */
  onPrice(callback: PriceCallback): void {
    this.callbacks.push(callback);
  }

  /**
   * Connect to WebSocket feed
   */
  connect(): void {
    if (this.status === "connected" || this.status === "connecting") return;

    this.status = "connecting";
    console.log(`[WSFeed] Connecting to ${this.url}...`);

    try {
      // In Node.js/server context, use 'ws' library
      // In browser context, use native WebSocket
      if (typeof WebSocket !== "undefined") {
        this.ws = new WebSocket(this.url);
        this.setupEventHandlers();
      } else {
        // Server-side: use polling fallback
        console.log("[WSFeed] WebSocket not available in server context. Using polling fallback.");
        this.status = "disconnected";
        this.startPollingFallback();
      }
    } catch (error) {
      console.error("[WSFeed] Connection error:", error);
      this.status = "disconnected";
      this.scheduleReconnect();
    }
  }

  /**
   * Subscribe to price updates for a market
   */
  subscribe(marketId: string): void {
    this.subscribedMarkets.add(marketId);

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: "subscribe",
          channel: "price",
          market: marketId,
        })
      );
      console.log(`[WSFeed] Subscribed to ${marketId}`);
    }
  }

  /**
   * Unsubscribe from a market
   */
  unsubscribe(marketId: string): void {
    this.subscribedMarkets.delete(marketId);

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: "unsubscribe",
          channel: "price",
          market: marketId,
        })
      );
    }
  }

  /**
   * Disconnect and clean up
   */
  disconnect(): void {
    this.status = "disconnected";
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    console.log("[WSFeed] Disconnected");
  }

  // --- Private methods ---

  private setupEventHandlers(): void {
    if (!this.ws) return;

    this.ws.onopen = () => {
      this.status = "connected";
      this.reconnectAttempts = 0;
      console.log("[WSFeed] Connected");

      // Resubscribe to all markets
      for (const marketId of this.subscribedMarkets) {
        this.subscribe(marketId);
      }

      // Start heartbeat
      this.startHeartbeat();
    };

    this.ws.onmessage = (event: MessageEvent) => {
      try {
        const msg: WSMessage = JSON.parse(event.data as string);
        this.handleMessage(msg);
      } catch {
        // Ignore parse errors for non-JSON messages (e.g. pong)
      }
    };

    this.ws.onclose = () => {
      this.status = "disconnected";
      if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
      console.log("[WSFeed] Connection closed");
      this.scheduleReconnect();
    };

    this.ws.onerror = (error: Event) => {
      console.error("[WSFeed] Error:", error);
    };
  }

  private handleMessage(msg: WSMessage): void {
    if (msg.type === "price_update" && msg.market) {
      const existing = this.lastPriceMap.get(msg.market) || { yesPrice: 0.5, noPrice: 0.5 };

      if (msg.side === "YES" && msg.price !== undefined) {
        existing.yesPrice = msg.price;
        existing.noPrice = 1 - msg.price;
      } else if (msg.side === "NO" && msg.price !== undefined) {
        existing.noPrice = msg.price;
        existing.yesPrice = 1 - msg.price;
      }

      this.lastPriceMap.set(msg.market, existing);

      // Notify all callbacks
      for (const cb of this.callbacks) {
        cb(msg.market, existing.yesPrice, existing.noPrice, msg.timestamp || Date.now());
      }
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: "ping" }));
      }
    }, 30_000); // Ping every 30s
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("[WSFeed] Max reconnect attempts reached. Falling back to polling.");
      this.startPollingFallback();
      return;
    }

    this.status = "reconnecting";
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30_000);
    this.reconnectAttempts++;

    console.log(`[WSFeed] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})...`);
    setTimeout(() => this.connect(), delay);
  }

  private startPollingFallback(): void {
    // Fall back to REST polling every 5 seconds (still faster than cron)
    console.log("[WSFeed] Starting REST polling fallback (5s interval)");
    setInterval(async () => {
      try {
        const { fetchPolymarketMarkets } = await import("../polymarket/client");
        const markets = await fetchPolymarketMarkets(100);
        for (const m of markets) {
          this.lastPriceMap.set(m.id, { yesPrice: m.yesPrice, noPrice: m.noPrice });
          for (const cb of this.callbacks) {
            cb(m.id, m.yesPrice, m.noPrice, Date.now());
          }
        }
      } catch (error) {
        console.error("[WSFeed] Polling error:", error);
      }
    }, 5_000);
  }
}

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------
let feedInstance: WebSocketPriceFeed | null = null;

export function getPriceFeed(): WebSocketPriceFeed {
  if (!feedInstance) {
    feedInstance = new WebSocketPriceFeed();
  }
  return feedInstance;
}
