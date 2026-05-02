"use client";

export function WinBar({ probability }: { probability: number }) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-3">
      <div className="flex justify-between text-[10px] text-[var(--muted)] mb-1.5">
        <span>You</span>
        <span className="font-semibold text-xs text-[var(--foreground)]">
          {probability}%
        </span>
        <span>Opp</span>
      </div>
      <div className="h-3 bg-red-900/50 rounded-full overflow-hidden flex">
        <div
          className="h-full bg-blue-500 rounded-l-full transition-all duration-500"
          style={{ width: `${probability}%` }}
        />
      </div>
    </div>
  );
}
