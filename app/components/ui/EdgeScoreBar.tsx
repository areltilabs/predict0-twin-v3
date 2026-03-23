// =============================================================================
// PREDICT0 TWIN v3 — EdgeScore Progress Bar
// Phase 2: Dashboard
// =============================================================================
// Animated gradient progress bar showing 0–100 EdgeScore.
// Color transitions from red (0) → yellow (40) → green (70) → blue (90+).
// =============================================================================

"use client";

interface EdgeScoreBarProps {
  score: number;
  showLabel?: boolean;
  height?: string;
}

function getScoreColor(score: number): string {
  if (score >= 90) return "#3b82f6"; // Blue-chip
  if (score >= 75) return "#22c55e"; // Low-risk green
  if (score >= 60) return "#eab308"; // Mid-risk yellow
  if (score >= 45) return "#f97316"; // High-risk orange
  if (score >= 30) return "#ef4444"; // Danger red
  return "#dc2626"; // Trap dark red
}

function getGlowClass(score: number): string {
  if (score >= 90) return "glow-blue";
  if (score >= 75) return "glow-green";
  return "";
}

export default function EdgeScoreBar({
  score,
  showLabel = true,
  height = "h-2",
}: EdgeScoreBarProps) {
  const clampedScore = Math.max(0, Math.min(100, score));
  const color = getScoreColor(clampedScore);
  const glow = getGlowClass(clampedScore);

  return (
    <div className="flex items-center gap-3 w-full">
      {/* Score number */}
      {showLabel && (
        <span
          className="text-sm font-mono font-bold min-w-[3ch] text-right"
          style={{ color }}
        >
          {Math.round(clampedScore)}
        </span>
      )}

      {/* Progress bar background */}
      <div className={`flex-1 ${height} bg-predict-border rounded-full overflow-hidden ${glow}`}>
        {/* Filled portion */}
        <div
          className={`${height} rounded-full transition-all duration-700 ease-out`}
          style={{
            width: `${clampedScore}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}
