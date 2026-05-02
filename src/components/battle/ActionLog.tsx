"use client";

import { ActionLogEntry } from "@/lib/battle/types";
import { useEffect, useRef } from "react";

export function ActionLog({ entries }: { entries: ActionLogEntry[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [entries.length]);

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-2 flex flex-col">
      <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-1.5">
        Action Log
      </div>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto max-h-[200px] space-y-0.5"
      >
        {entries.length === 0 && (
          <div className="text-xs text-[var(--muted)] py-2">
            No actions yet
          </div>
        )}
        {entries.map((entry, i) => (
          <div key={i} className="flex gap-2 text-[11px]">
            <span className="text-[var(--muted)] shrink-0">T{entry.turn}</span>
            <span
              className={
                entry.actor === "player"
                  ? "text-blue-400"
                  : "text-red-400"
              }
            >
              {entry.actor === "player" ? "You" : "Opp"}
            </span>
            <span className="text-[var(--foreground)]">{entry.action}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
