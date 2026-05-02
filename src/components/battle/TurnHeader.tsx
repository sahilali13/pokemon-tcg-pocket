"use client";

import { GameState } from "@/lib/battle/types";

export function TurnHeader({ state }: { state: GameState }) {
  const isPlayerTurn = state.currentTurnPlayer === "player";

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold">Turn {state.turnNumber}</span>
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${isPlayerTurn ? "bg-blue-600 text-[var(--foreground)]" : "bg-red-600 text-[var(--foreground)]"}`}
        >
          {isPlayerTurn ? "Your Turn" : "Opponent's Turn"}
        </span>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <span className="text-blue-400">You: {state.player.prizePoints}pt</span>
        <span className="text-red-400">Opp: {state.opponent.prizePoints}pt</span>
      </div>
    </div>
  );
}
