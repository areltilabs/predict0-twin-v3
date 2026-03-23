// =============================================================================
// PREDICT0 TWIN v3 — Mobile Bottom Navigation
// =============================================================================
// Thumb-friendly bottom nav bar for phone control of the bot farm.
// =============================================================================

"use client";

interface MobileNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isPanicActive: boolean;
}

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "scores", label: "Scores", icon: "⚡" },
  { id: "trades", label: "Trades", icon: "💰" },
  { id: "agents", label: "Agents", icon: "🤖" },
  { id: "settings", label: "Settings", icon: "⚙️" },
];

export default function MobileNav({
  activeTab,
  onTabChange,
  isPanicActive,
}: MobileNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-predict-card/95 backdrop-blur-xl border-t border-predict-border safe-area-bottom md:hidden">
      {isPanicActive && (
        <div className="bg-red-600/20 border-b border-red-500/30 px-4 py-1.5 text-center">
          <span className="text-xs text-red-400 font-bold animate-pulse">
            🛑 PANIC ACTIVE — All Trading Halted
          </span>
        </div>
      )}
      <div className="flex items-center justify-around px-2 py-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-[56px] ${
              activeTab === tab.id
                ? "bg-predict-accent/15 text-predict-accent"
                : "text-slate-500 active:bg-predict-border"
            }`}
          >
            <span className="text-lg">{tab.icon}</span>
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
