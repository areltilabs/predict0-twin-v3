// =============================================================================
// PREDICT0 TWIN v3 — Notifications API
// =============================================================================
// GET: Fetch recent notifications (for polling/SSE fallback)
// POST: Register push subscription
// =============================================================================

import { NextRequest, NextResponse } from "next/server";
import {
  getRecentNotifications,
  getNotificationsSince,
  addSubscription,
} from "@/src/lib/notifications/pushService";

export const runtime = "nodejs";

// GET: Fetch notifications (polling endpoint for mobile)
export async function GET(request: NextRequest) {
  const since = request.nextUrl.searchParams.get("since");

  const notifications = since
    ? getNotificationsSince(since)
    : getRecentNotifications(20);

  return NextResponse.json({
    success: true,
    notifications,
    count: notifications.length,
    timestamp: new Date().toISOString(),
  });
}

// POST: Register push subscription
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subscription } = body as { subscription: PushSubscription };

    if (!subscription || !subscription.endpoint) {
      return NextResponse.json(
        { success: false, error: "Invalid subscription object" },
        { status: 400 }
      );
    }

    addSubscription(subscription);

    return NextResponse.json({
      success: true,
      message: "Push subscription registered.",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}
