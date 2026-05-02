"use client";

import { GameState, GameAction, CardData } from "@/lib/battle/types";
import { PokemonSlot, EmptySlot } from "./PokemonSlot";
import { useState } from "react";
import { CardPicker } from "./CardPicker";

export function BoardPanel({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  const [pickingFor, setPickingFor] = useState<"active" | "bench" | null>(null);
  const { player } = state;

  const basicPokemonInHand = player.hand.filter(
    (c) => c.stage === "Basic" && !["Supporter", "Item", "Stadium", "Pokemon Tool"].includes(c.type),
  );

  function handlePickCard(card: CardData) {
    if (pickingFor === "active") {
      dispatch({ type: "PLAY_POKEMON_ACTIVE", cardId: card.id });
    } else if (pickingFor === "bench") {
      dispatch({ type: "PLAY_POKEMON_BENCH", cardId: card.id });
    }
    setPickingFor(null);
  }

  return (
    <div className="space-y-2">
      <div className="text-[10px] text-[var(--muted)]/50 uppercase tracking-widest mb-1">
        Your Board
      </div>

      {player.active ? (
        <PokemonSlot
          pokemon={player.active}
          energyType={player.energyType}
          label="Active"
          large
          onRemove={() =>
            dispatch({ type: "REMOVE_FROM_PLAY", side: "player", slot: "active" })
          }
        />
      ) : (
        <EmptySlot
          label="+ Set Active Pokemon"
          onClick={
            basicPokemonInHand.length > 0
              ? () => setPickingFor("active")
              : undefined
          }
        />
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {player.bench.map((bp, i) =>
          bp ? (
            <PokemonSlot
              key={i}
              pokemon={bp}
              energyType={player.energyType}
              onRemove={() =>
                dispatch({ type: "REMOVE_FROM_PLAY", side: "player", slot: i })
              }
            />
          ) : (
            <EmptySlot
              key={i}
              label="+"
              onClick={
                basicPokemonInHand.length > 0
                  ? () => setPickingFor("bench")
                  : undefined
              }
            />
          ),
        )}
      </div>

      {pickingFor && (
        <CardPicker
          cards={basicPokemonInHand}
          title={
            pickingFor === "active"
              ? "Select Active Pokemon"
              : "Select Bench Pokemon"
          }
          onSelect={handlePickCard}
          onClose={() => setPickingFor(null)}
        />
      )}
    </div>
  );
}
