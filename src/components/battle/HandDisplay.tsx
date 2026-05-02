"use client";

import { GameState, GameAction, CardData } from "@/lib/battle/types";
import { TYPE_COLORS } from "@/lib/battle/type-matchups";
import { useState } from "react";

function CardInHand({
  card,
  state,
  dispatch,
}: {
  card: CardData;
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  const [showActions, setShowActions] = useState(false);
  const isPokemon = !["Supporter", "Item", "Stadium", "Pokemon Tool"].includes(
    card.type,
  );
  const isBasic = card.stage === "Basic";
  const borderColor = TYPE_COLORS[card.type] ?? TYPE_COLORS.Colorless;

  const canPlayActive = isPokemon && isBasic && !state.player.active;
  const canPlayBench =
    isPokemon && isBasic && state.player.bench.some((b) => b === null);
  const canEvolve =
    isPokemon &&
    (card.stage === "Stage 1" || card.stage === "Stage 2");
  const isTrainer = !isPokemon;
  const canPlayTrainer =
    isTrainer &&
    (card.type !== "Supporter" || !state.player.supporterPlayedThisTurn);

  return (
    <div
      className="relative flex-shrink-0 group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div
        className="w-14 h-20 rounded border-2 overflow-hidden cursor-pointer hover:scale-105 transition-transform"
        style={{ borderColor }}
      >
        {card.image_url ? (
          <img
            src={card.image_url}
            alt={card.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[var(--border)] flex items-center justify-center text-[8px] text-[var(--muted)] text-center p-0.5">
            {card.name}
          </div>
        )}
      </div>
      <div className="text-[8px] text-center text-[var(--muted)] mt-0.5 truncate w-14">
        {card.name}
      </div>

      {showActions && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 bg-[var(--sidebar)] border border-[var(--border)] rounded-lg p-1.5 shadow-lg z-10 min-w-[100px] space-y-1">
          {canPlayActive && (
            <button
              className="w-full text-[10px] px-2 py-1 rounded bg-[var(--accent)] text-[var(--foreground)] hover:bg-[var(--accent-hover)]"
              onClick={() =>
                dispatch({ type: "PLAY_POKEMON_ACTIVE", cardId: card.id })
              }
            >
              Play Active
            </button>
          )}
          {canPlayBench && (
            <button
              className="w-full text-[10px] px-2 py-1 rounded bg-green-700 text-[var(--foreground)] hover:bg-green-600"
              onClick={() =>
                dispatch({ type: "PLAY_POKEMON_BENCH", cardId: card.id })
              }
            >
              Play Bench
            </button>
          )}
          {canEvolve && (
            <EvolveButtons card={card} state={state} dispatch={dispatch} />
          )}
          {canPlayTrainer && (
            <button
              className="w-full text-[10px] px-2 py-1 rounded bg-purple-700 text-[var(--foreground)] hover:bg-purple-600"
              onClick={() =>
                dispatch({ type: "PLAY_TRAINER", cardId: card.id })
              }
            >
              Play {card.type}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function EvolveButtons({
  card,
  state,
  dispatch,
}: {
  card: CardData;
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  const targets: { slot: "active" | number; name: string }[] = [];

  if (state.player.active && state.player.active.turnsInPlay >= 1) {
    const prev = state.player.active.card;
    if (
      (card.stage === "Stage 1" && prev.stage === "Basic") ||
      (card.stage === "Stage 2" && prev.stage === "Stage 1")
    ) {
      targets.push({ slot: "active", name: prev.name });
    }
  }

  state.player.bench.forEach((bp, i) => {
    if (!bp || bp.turnsInPlay < 1) return;
    if (
      (card.stage === "Stage 1" && bp.card.stage === "Basic") ||
      (card.stage === "Stage 2" && bp.card.stage === "Stage 1")
    ) {
      targets.push({ slot: i, name: bp.card.name });
    }
  });

  return (
    <>
      {targets.map((t) => (
        <button
          key={String(t.slot)}
          className="w-full text-[10px] px-2 py-1 rounded bg-orange-700 text-[var(--foreground)] hover:bg-orange-600"
          onClick={() =>
            dispatch({
              type: "EVOLVE_POKEMON",
              targetSlot: t.slot,
              cardId: card.id,
            })
          }
        >
          Evolve {t.name}
        </button>
      ))}
    </>
  );
}

export function HandDisplay({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-lg p-2">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-[var(--muted)] uppercase tracking-wider">
          Hand
        </span>
        <span className="text-[10px] text-[var(--muted)]">
          {state.player.hand.length} cards
        </span>
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {state.player.hand.length === 0 && (
          <div className="text-xs text-[var(--muted)] py-2">Empty hand</div>
        )}
        {state.player.hand.map((card, i) => (
          <CardInHand key={`${card.id}-${i}`} card={card} state={state} dispatch={dispatch} />
        ))}
      </div>
    </div>
  );
}
