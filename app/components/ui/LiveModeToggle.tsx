// =============================================================================
// PREDICT0 TWIN v3 — Live Mode Toggle (3-Step Confirmation)
// =============================================================================
// The explicit confirmation UI for transitioning from paper to live mode.
// Requires 3 deliberate steps to prevent accidental activation.
// Even when "live" — execution still goes through all safety gates.
// =============================================================================

"use client";

import { useState } from "react";

interface LiveModeToggleProps {
  isLive: boolean;
  onToggle: (live: boolean) => void;
}

export default function LiveModeToggle({ isLive, onToggle }: LiveModeToggleProps) {
  const [step, setStep] = useState(0);
  // 0: closed, 1: first warning, 2: type confirmation, 3: final confirm
  const [typedConfirm, setTypedConfirm] = useState("");

  const CONFIRM_PHRASE = "GO LIVE";

  const handleInitiate = () => {
    if (isLive) {
      // Switching to paper — no confirmation needed
      onToggle(false);
      return;
    }
    setStep(1);
  };

  const handleFinalConfirm = () => {
    if (typedConfirm === CONFIRM_PHRASE) {
      setStep(0);
      setTypedConfirm("");
      onToggle(true);
    }
  };

  const handleCancel = () => {
    setStep(0);
    setTypedConfirm("");
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={handleInitiate}
        className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border-2 transition-all ${
          isLive
            ? "bg-red-500/20 border-red-500 text-red-400 hover:bg-red-500/30"
            : "bg-predict-card border-green-500/30 text-green-400/70 hover:border-green-500 hover:text-green-400"
        }`}
      >
        {isLive ? "🔴 LIVE — Switch to Paper" : "📄 PAPER — Enable Live"}
      </button>

      {/* Step 1: Initial Warning */}
      {step === 1 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="glass-card p-6 max-w-sm w-full text-center">
            <div className="text-4xl mb-3">⚠️</div>
            <h3 className="text-lg font-bold text-yellow-400 mb-2">
              Enable Live Trading?
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              This will submit REAL orders to Polymarket with REAL money.
              All safety limits still apply (2% max, $100 daily loss limit, panic button).
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleCancel}
                className="px-5 py-2.5 rounded-lg bg-predict-card border border-predict-border text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-lg bg-yellow-600/20 border border-yellow-500/50 text-yellow-400 font-bold"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Type Confirmation */}
      {step === 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="glass-card p-6 max-w-sm w-full text-center">
            <div className="text-4xl mb-3">🔐</div>
            <h3 className="text-lg font-bold text-red-400 mb-2">
              Final Confirmation
            </h3>
            <p className="text-sm text-slate-400 mb-4">
              Type <span className="font-mono text-white font-bold">{CONFIRM_PHRASE}</span> to enable live execution:
            </p>
            <input
              type="text"
              value={typedConfirm}
              onChange={(e) => setTypedConfirm(e.target.value.toUpperCase())}
              placeholder={CONFIRM_PHRASE}
              className="w-full px-4 py-3 rounded-lg bg-predict-bg border border-predict-border text-center font-mono text-lg text-white placeholder:text-slate-600 focus:outline-none focus:border-red-500"
              autoFocus
            />
            <div className="flex gap-3 justify-center mt-4">
              <button
                onClick={handleCancel}
                className="px-5 py-2.5 rounded-lg bg-predict-card border border-predict-border text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleFinalConfirm}
                disabled={typedConfirm !== CONFIRM_PHRASE}
                className={`px-5 py-2.5 rounded-lg font-bold transition-all ${
                  typedConfirm === CONFIRM_PHRASE
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-predict-border text-slate-600 cursor-not-allowed"
                }`}
              >
                ACTIVATE LIVE MODE
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
