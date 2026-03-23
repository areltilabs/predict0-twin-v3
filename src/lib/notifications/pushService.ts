// =============================================================================
// PREDICT0 TWIN v3 — Push Notification Service
// =============================================================================
// Manages web push subscriptions and sends notifications for:
// - New trade executions
// - Position stop-loss / take-profit triggers
// - Daily PnL summaries
// - Panic alerts
// - EdgeScore threshold crossings
// =============================================================================

export type NotificationType =
  | "trade"       // New trade opened/closed
  | "alert"       // Risk alert, panic, daily loss limit
  | "pnl"         // Daily PnL summary
  | "edgescore"   // High EdgeScore market found
  | "system";     // System status

export interface PushPayload {
  title: string;
  body: string;
  type: NotificationType;
  tag?: string;
  url?: string;
  data?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// In-memory subscription store (replace with Supabase in production)
// ---------------------------------------------------------------------------
const subscriptions: PushSubscription[] = [];

export function addSubscription(sub: PushSubscription): void {
  // Avoid duplicates by endpoint
  const exists = subscriptions.some(
    (s) => s.endpoint === sub.endpoint
  );
  if (!exists) {
    subscriptions.push(sub);
    console.log(`[Push] Subscription added. Total: ${subscriptions.length}`);
  }
}

export function removeSubscription(endpoint: string): void {
  const idx = subscriptions.findIndex((s) => s.endpoint === endpoint);
  if (idx >= 0) {
    subscriptions.splice(idx, 1);
    console.log(`[Push] Subscription removed. Total: ${subscriptions.length}`);
  }
}

export function getSubscriptionCount(): number {
  return subscriptions.length;
}

// ---------------------------------------------------------------------------
// Send push notification to all subscribers
// ---------------------------------------------------------------------------
export async function sendPushToAll(payload: PushPayload): Promise<number> {
  // In production, use web-push library with VAPID keys.
  // For now, we store the notification and clients poll via SSE/fetch.
  console.log(
    `[Push] Broadcasting: "${payload.title}" to ${subscriptions.length} subscribers`
  );

  // Store in notification queue for SSE clients
  notificationQueue.push({
    ...payload,
    timestamp: new Date().toISOString(),
    id: `notif-${Date.now()}`,
  });

  // Trim queue to last 100 notifications
  if (notificationQueue.length > 100) {
    notificationQueue.splice(0, notificationQueue.length - 100);
  }

  return subscriptions.length;
}

// ---------------------------------------------------------------------------
// Notification queue (for SSE/polling fallback)
// ---------------------------------------------------------------------------
export interface StoredNotification extends PushPayload {
  id: string;
  timestamp: string;
}

const notificationQueue: StoredNotification[] = [];

export function getRecentNotifications(
  limit: number = 20
): StoredNotification[] {
  return notificationQueue.slice(-limit);
}

export function getNotificationsSince(
  sinceTimestamp: string
): StoredNotification[] {
  return notificationQueue.filter((n) => n.timestamp > sinceTimestamp);
}

// ---------------------------------------------------------------------------
// Pre-built notification templates
// ---------------------------------------------------------------------------
export function tradeOpenedNotification(
  marketId: string,
  side: string,
  sizeUsd: number,
  edgeScore: number
): PushPayload {
  return {
    title: `📝 New Trade: ${side} @ $${sizeUsd.toFixed(0)}`,
    body: `${marketId.slice(0, 30)}... | EdgeScore: ${edgeScore.toFixed(0)}`,
    type: "trade",
    tag: `trade-${marketId}`,
    url: "/",
  };
}

export function tradeClosedNotification(
  marketId: string,
  pnl: number,
  status: string
): PushPayload {
  const emoji = pnl >= 0 ? "✅" : "🛑";
  const sign = pnl >= 0 ? "+" : "";
  return {
    title: `${emoji} Trade ${status}: ${sign}$${pnl.toFixed(2)}`,
    body: `${marketId.slice(0, 30)}...`,
    type: "trade",
    tag: `trade-close-${marketId}`,
    url: "/",
  };
}

export function panicNotification(activated: boolean): PushPayload {
  return {
    title: activated ? "🚨 PANIC STOP ACTIVATED" : "✅ Panic Stop Deactivated",
    body: activated
      ? "All trading halted immediately. Open positions preserved."
      : "Trading resumed. Bot farm is active.",
    type: "alert",
    tag: "panic",
    url: "/",
  };
}

export function dailyPnlNotification(
  dailyPnl: number,
  totalBalance: number,
  openPositions: number,
  winRate: number
): PushPayload {
  const sign = dailyPnl >= 0 ? "+" : "";
  const emoji = dailyPnl >= 0 ? "📈" : "📉";
  return {
    title: `${emoji} Daily PnL: ${sign}$${dailyPnl.toFixed(2)}`,
    body: `Balance: $${totalBalance.toFixed(0)} | ${openPositions} open | Win rate: ${(winRate * 100).toFixed(0)}%`,
    type: "pnl",
    tag: "daily-pnl",
    url: "/",
  };
}

export function highEdgeScoreNotification(
  marketQuestion: string,
  edgeScore: number,
  tier: string
): PushPayload {
  return {
    title: `⚡ High EdgeScore: ${edgeScore.toFixed(0)} (${tier})`,
    body: marketQuestion.slice(0, 80),
    type: "edgescore",
    tag: `edge-${edgeScore.toFixed(0)}`,
    url: "/",
  };
}
