"use client";

import { useReducer, useState, useMemo } from "react";
import { GameAction, GameState } from "@/lib/battle/types";
import { createInitialState, gameReducer } from "@/lib/battle/game-state";
import { generateRecommendations } from "@/lib/battle/recommendation";
import { calculateWinProbability } from "@/lib/battle/win-probability";
import { SetupPhase } from "./SetupPhase";
import { TurnHeader } from "./TurnHeader";
import { BoardPanel } from "./BoardPanel";
import { OpponentPanel } from "./OpponentPanel";
import { HandDisplay } from "./HandDisplay";
import { ActionBar } from "./ActionBar";
import { ActionLog } from "./ActionLog";
import { RecommendationPanel } from "./RecommendationPanel";
import { WinBar } from "./WinBar";

function BattlePlaying({
  initialState,
  onReset,
}: {
  initialState: GameState;
  onReset: () => void;
}) {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);

  const recommendations = useMemo(
    () => generateRecommendations(gameState),
    [gameState],
  );

  const winProbability = useMemo(
    () => calculateWinProbability(gameState),
    [gameState],
  );

  if (gameState.phase === "finished") {
    return (
      <div className="max-w-md mx-auto mt-20 text-center">
        <h2 className="text-xl font-semibold text-[var(--foreground)] mb-2">
          {gameState.winner === "player" ? "Victory" : "Defeat"}
        </h2>
        <p className="text-[var(--muted)]/70 text-sm mb-2">
          {gameState.player.prizePoints} - {gameState.opponent.prizePoints}
        </p>
        <p className="text-[var(--muted)]/30 text-xs mb-8">
          {gameState.actionLog.length} actions over {gameState.turnNumber} turns
        </p>
        <button
          onClick={onReset}
          className="px-6 py-2.5 rounded-lg bg-[var(--border)] hover:bg-[var(--accent)]/10 text-sm text-[var(--foreground)]/80 transition-all duration-200 active:scale-[0.98]"
        >
          New Battle
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <TurnHeader state={gameState} />
        </div>
        <div className="w-52">
          <WinBar probability={winProbability} />
        </div>
        <button
          onClick={onReset}
          className="text-[11px] px-3 py-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)]/60 hover:text-[var(--muted)] hover:border-red-500/30 transition-all duration-200"
        >
          End
        </button>
      </div>

      <div className="grid grid-cols-[1fr_240px_1fr] gap-3">
        <div className="space-y-3">
          <BoardPanel state={gameState} dispatch={dispatch} />
          <HandDisplay state={gameState} dispatch={dispatch} />
        </div>

        <div className="space-y-3">
          <ActionBar state={gameState} dispatch={dispatch} />
          <ActionLog entries={gameState.actionLog} />
        </div>

        <div className="space-y-3">
          <OpponentPanel state={gameState} dispatch={dispatch} />
          <RecommendationPanel
            recommendations={recommendations}
            onExecute={dispatch}
          />
        </div>
      </div>
    </div>
  );
}

export default function BattleAdvisor() {
  const [initialState, setInitialState] = useState<GameState | null>(null);

  if (!initialState) {
    return (
      <SetupPhase
        onStart={(goesFirst: boolean) => {
          setInitialState(createInitialState(goesFirst));
        }}
      />
    );
  }

  return (
    <BattlePlaying
      initialState={initialState}
      onReset={() => setInitialState(null)}
    />
  );
}
