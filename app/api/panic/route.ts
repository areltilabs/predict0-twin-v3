// =============================================================================
// PREDICT0 TWIN v3 — Panic Button API
// Phase 5: Risk + Learning
// =============================================================================
// POST: Toggle panic stop on/off. Requires explicit confirmation.
// GET: Check current panic state.
// =============================================================================

import { NextRequest, NextResponse } from "next/server";
import { activatePanic, deactivatePanic, isPanicActive, getBankroll } from "@/src/lib/risk/riskManager";

export const runtime = "nodejs";

// GET: Check panic state
export async function GET() {
  return NextResponse.json({
    isPanicActive: isPanicActive(),
    bankroll: getBankroll(),
    timestamp: new Date().toISOString(),
  });
}

// POST: Toggle panic
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body as { action: "activate" | "deactivate" };

    if (action === "activate") {
      activatePanic();
      console.log("[PANIC] 🛑 Panic stop ACTIVATED by user.");
      return NextResponse.json({
        success: true,
        isPanicActive: true,
        message: "Panic stop activated. All trading halted immediately.",
      });
    } else if (action === "deactivate") {
      deactivatePanic();
      console.log("[PANIC] ✅ Panic stop DEACTIVATED by user.");
      return NextResponse.json({
        success: true,
        isPanicActive: false,
        message: "Panic stop deactivated. Trading resumed.",
      });
    } else {
      return NextResponse.json(
        { success: false, error: "Invalid action. Use 'activate' or 'deactivate'." },
        { status: 400 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Invalid request body" },
      { status: 400 }
    );
  }
}
