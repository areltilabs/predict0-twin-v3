// =============================================================================
// PREDICT0 TWIN v3 — Stat Card Component
// Phase 2: Dashboard
// =============================================================================
// Glassmorphic stat card for the top row of the dashboard.
// =============================================================================

"use client";

interface StatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: string;
  trend?: "up" | "down" | "neutral";
  glowColor?: string;
}

export default function StatCard({
  label,
  value,
  subValue,
  icon,
  trend,
  glowColor,
}: StatCardProps) {
  const trendColor =
    trend === "up"
      ? "text-green-400"
      : trend === "down"
        ? "text-red-400"
        : "text-slate-400";

  return (
    <div
      className="glass-card p-5 flex flex-col gap-1"
      style={
        glowColor
          ? { boxShadow: `0 0 20px ${glowColor}20, 0 0 40px ${glowColor}10` }
          : undefined
      }
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      <div className="text-2xl font-bold font-mono">{value}</div>
      {subValue && (
        <span className={`text-xs font-medium ${trendColor}`}>
          {trend === "up" && "▲ "}
          {trend === "down" && "▼ "}
          {subValue}
        </span>
      )}
    </div>
  );
}
