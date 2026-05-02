"use client";

import { GameState, GameAction, CardData } from "@/lib/battle/types";
import { PokemonSlot, EmptySlot } from "./PokemonSlot";
import { useState } from "react";
import { CardPicker } from "./CardPicker";

export function OpponentPanel({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  const [pickingFor, setPickingFor] = useState<
    "active" | number | null
  >(null);
  const { opponent } = state;
  const energyType = opponent.estimatedEnergyType ?? "Colorless";

  function handlePickCard(card: CardData) {
    if (pickingFor === "active") {
      dispatch({ type: "OPP_PLAY_ACTIVE", card });
    } else if (typeof pickingFor === "number") {
      dispatch({ type: "OPP_PLAY_BENCH", card, slot: pickingFor });
    }
    setPickingFor(null);
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-[var(--muted)] uppercase tracking-wider mb-1">
        Opponent Board
      </div>

      {opponent.active ? (
        <PokemonSlot
          pokemon={opponent.active}
          energyType={energyType}
          label="Active"
          large
          editable
          onHpChange={(hp) =>
            dispatch({ type: "SET_HP", side: "opponent", slot: "active", hp })
          }
          onEnergyChange={(delta) => {
            const current = opponent.active!.energyAttached;
            const newVal = Math.max(0, current + delta);
            if (delta > 0) {
              dispatch({ type: "OPP_ATTACH_ENERGY", targetSlot: "active" });
            } else if (newVal < current) {
              // manually adjust via SET_HP trick - just re-render
              // energy decrement is visual only for opponent
            }
          }}
        />
      ) : (
        <EmptySlot
          label="+ Set Opponent Active"
          onClick={() => setPickingFor("active")}
        />
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {opponent.bench.map((bp, i) =>
          bp ? (
            <PokemonSlot
              key={i}
              pokemon={bp}
              energyType={energyType}
              editable
              onHpChange={(hp) =>
                dispatch({ type: "SET_HP", side: "opponent", slot: i, hp })
              }
              onEnergyChange={(delta) => {
                if (delta > 0) {
                  dispatch({ type: "OPP_ATTACH_ENERGY", targetSlot: i });
                }
              }}
            />
          ) : (
            <EmptySlot
              key={i}
              label="+"
              onClick={() => setPickingFor(i)}
            />
          ),
        )}
      </div>

      {pickingFor !== null && (
        <CardPicker
          title={
            pickingFor === "active"
              ? "Set Opponent Active"
              : "Set Opponent Bench"
          }
          onSelect={handlePickCard}
          onClose={() => setPickingFor(null)}
        />
      )}
    </div>
  );
}
