"use client";

import { TYPE_COLORS } from "@/lib/battle/type-matchups";

export function EnergyDisplay({
  count,
  type,
  size = "sm",
}: {
  count: number;
  type: string;
  size?: "sm" | "md";
}) {
  const color = TYPE_COLORS[type] ?? TYPE_COLORS.Colorless;
  const dotSize = size === "sm" ? "w-3 h-3" : "w-4 h-4";

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`${dotSize} rounded-full border border-[var(--border)]`}
          style={{ backgroundColor: color }}
        />
      ))}
      {count === 0 && (
        <span className="text-xs text-[var(--muted)]">0</span>
      )}
    </div>
  );
}
