"use client";

import { Recommendation, GameAction } from "@/lib/battle/types";

const PRIORITY_COLORS = {
  critical: "border-red-500 bg-red-500/10",
  high: "border-orange-500 bg-orange-500/10",
  medium: "border-blue-500 bg-blue-500/10",
  low: "border-[var(--border)] bg-transparent",
};

const CATEGORY_ICONS: Record<string, string> = {
  attack: "⚔️",
  retreat: "🛡️",
  energy: "⚡",
  evolve: "⬆️",
  trainer: "🃏",
  promote: "👆",
  threat: "⚠️",
};

export function RecommendationPanel({
  recommendations,
  onExecute,
}: {
  recommendations: Recommendation[];
  onExecute: (action: GameAction) => void;
}) {
  if (recommendations.length === 0) {
    return (
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-3">
        <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-2">
          Recommendations
        </div>
        <div className="text-xs text-[var(--muted)]">
          Waiting for game state...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-2">
      <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-2">
        Recommendations
      </div>
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
        {recommendations.map((rec, i) => (
          <div
            key={i}
            className={`rounded-lg border p-2 ${PRIORITY_COLORS[rec.priority]}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">
                    {CATEGORY_ICONS[rec.category] ?? "•"}
                  </span>
                  <span className="text-xs font-semibold">{rec.action}</span>
                </div>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">
                  {rec.reasoning}
                </p>
              </div>
              {rec.autoAction && (
                <button
                  onClick={() => onExecute(rec.autoAction!)}
                  className="shrink-0 text-[10px] px-2 py-1 rounded bg-[var(--accent)] text-[var(--foreground)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Do it
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
