"use client";

import { useState } from "react";

export function SetupPhase({
  onStart,
}: {
  onStart: (goesFirst: boolean) => void;
}) {
  const [goesFirst, setGoesFirst] = useState(false);

  return (
    <div className="max-w-md mx-auto mt-16 space-y-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)] mb-1">
          Battle Setup
        </h2>
        <p className="text-sm text-[var(--muted)]/70">
          Choose who goes first. You will add cards as you draw them.
        </p>
      </div>

      <div className="space-y-3">
        <label className="text-[11px] text-[var(--muted)]/70 uppercase tracking-widest block">
          Turn Order
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => setGoesFirst(true)}
            className={`flex-1 text-sm py-3 rounded-lg border transition-all duration-200 active:scale-[0.98] ${
              goesFirst
                ? "border-blue-500/30 bg-blue-500/10 text-[var(--foreground)]"
                : "border-[var(--border)] text-[var(--muted)]/70 hover:border-[var(--muted)]/30"
            }`}
          >
            I Go First
          </button>
          <button
            onClick={() => setGoesFirst(false)}
            className={`flex-1 text-sm py-3 rounded-lg border transition-all duration-200 active:scale-[0.98] ${
              !goesFirst
                ? "border-blue-500/30 bg-blue-500/10 text-[var(--foreground)]"
                : "border-[var(--border)] text-[var(--muted)]/70 hover:border-[var(--muted)]/30"
            }`}
          >
            Opponent Goes First
          </button>
        </div>
      </div>

      <button
        onClick={() => onStart(goesFirst)}
        className="w-full py-3 rounded-lg bg-[var(--border)] hover:bg-[var(--accent)]/10 text-sm text-[var(--foreground)] font-medium transition-all duration-200 active:scale-[0.98]"
      >
        Start Battle
      </button>
    </div>
  );
}
