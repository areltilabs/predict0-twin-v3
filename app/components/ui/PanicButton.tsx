// =============================================================================
// PREDICT0 TWIN v3 — Panic Button Component
// Phase 2: Dashboard (enforced in Phase 5)
// =============================================================================
// Big red button that immediately halts all trading activity.
// Requires confirmation modal before activating.
// =============================================================================

"use client";

import { useState } from "react";

interface PanicButtonProps {
  isPanicActive: boolean;
  onTogglePanic: () => void;
}

export default function PanicButton({
  isPanicActive,
  onTogglePanic,
}: PanicButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleClick = () => {
    if (isPanicActive) {
      // Deactivating panic — just do it
      onTogglePanic();
    } else {
      // Activating panic — show confirmation
      setShowConfirm(true);
    }
  };

  const confirmPanic = () => {
    setShowConfirm(false);
    onTogglePanic();
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={`
          relative px-6 py-3 rounded-xl font-bold text-sm uppercase tracking-wider
          transition-all duration-300 border-2
          ${
            isPanicActive
              ? "bg-red-600/20 border-red-500 text-red-400 hover:bg-red-600/30 animate-pulse"
              : "bg-predict-card border-red-500/50 text-red-400 hover:bg-red-500/10 hover:border-red-500"
          }
        `}
      >
        {isPanicActive ? "🛑 PANIC ACTIVE — Click to Resume" : "🛑 PANIC STOP"}
      </button>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-md w-full mx-4 text-center">
            <div className="text-4xl mb-4">🚨</div>
            <h3 className="text-xl font-bold text-red-400 mb-2">
              Activate Panic Stop?
            </h3>
            <p className="text-slate-400 mb-6 text-sm">
              This will immediately halt ALL trading activity. No new positions
              will be opened. Existing positions will be preserved but not managed.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-6 py-2.5 rounded-lg bg-predict-card border border-predict-border text-slate-300 hover:bg-predict-border transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmPanic}
                className="px-6 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors"
              >
                ACTIVATE PANIC STOP
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
