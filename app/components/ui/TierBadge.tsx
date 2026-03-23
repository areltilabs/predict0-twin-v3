// =============================================================================
// PREDICT0 TWIN v3 — Tier Badge Component
// Phase 2: Dashboard
// =============================================================================
// Displays the risk tier as a color-coded badge (viral screenshot style).
// =============================================================================

"use client";

import type { RiskTier } from "@/src/lib/types";

const TIER_STYLES: Record<RiskTier, string> = {
  "BLUE-CHIP": "tier-badge-bluechip",
  "LOW-RISK": "tier-badge-lowrisk",
  "MID-RISK": "tier-badge-midrisk",
  "HIGH-RISK": "tier-badge-highrisk",
  "DANGER ZONE": "tier-badge-danger",
  "LIKELY TRAP": "tier-badge-trap",
};

const TIER_ICONS: Record<RiskTier, string> = {
  "BLUE-CHIP": "💎",
  "LOW-RISK": "✅",
  "MID-RISK": "⚡",
  "HIGH-RISK": "⚠️",
  "DANGER ZONE": "🔴",
  "LIKELY TRAP": "💀",
};

interface TierBadgeProps {
  tier: RiskTier;
  showIcon?: boolean;
}

export default function TierBadge({ tier, showIcon = true }: TierBadgeProps) {
  return (
    <span className={`tier-badge ${TIER_STYLES[tier]}`}>
      {showIcon && <span className="mr-1">{TIER_ICONS[tier]}</span>}
      {tier}
    </span>
  );
}
