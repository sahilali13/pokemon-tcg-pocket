"use client";

import { useState } from "react";
import { GameState, GameAction, CardData } from "@/lib/battle/types";
import { canAffordAttack } from "@/lib/battle/damage-calc";
import { CardPicker } from "./CardPicker";

export function ActionBar({
  state,
  dispatch,
}: {
  state: GameState;
  dispatch: (action: GameAction) => void;
}) {
  const [showAddCard, setShowAddCard] = useState(false);
  const [showEnergyPicker, setShowEnergyPicker] = useState(false);
  const [showAttackPicker, setShowAttackPicker] = useState(false);
  const [showRetreatPicker, setShowRetreatPicker] = useState(false);
  const [showOppPicker, setShowOppPicker] = useState<"active" | "bench" | "retreat" | null>(null);
  const [showOppAttack, setShowOppAttack] = useState(false);
  const [oppDamage, setOppDamage] = useState("");
  const [oppAttackName, setOppAttackName] = useState("");

  const { player, opponent } = state;

  const canEnergy = !player.energyAttachedThisTurn;
  const canRetreat =
    !player.retreatedThisTurn &&
    player.active !== null &&
    (player.active?.card.retreat_cost ?? 0) <= (player.active?.energyAttached ?? 0) &&
    player.bench.some((b) => b !== null);

  const affordableAttacks = player.active
    ? player.active.card.attacks
        .map((a, i) => ({ attack: a, index: i }))
        .filter(({ attack }) =>
          canAffordAttack(player.active!, attack, player.energyType),
        )
    : [];

  return (
    <div className="space-y-2">
      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-3">
        <div className="text-[10px] text-[var(--muted)]/50 uppercase tracking-widest mb-2">
          Your Actions
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setShowAddCard(true)}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)] transition-all duration-200 active:scale-[0.98]"
          >
            Add Card
          </button>
          <button
            disabled={!canEnergy}
            onClick={() => setShowEnergyPicker(true)}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-amber-500/10 text-[var(--muted)] hover:text-amber-400 disabled:opacity-20 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
          >
            Attach Energy
          </button>
          <button
            disabled={affordableAttacks.length === 0 || !opponent.active}
            onClick={() =>
              affordableAttacks.length === 1
                ? dispatch({ type: "ATTACK", attackIndex: affordableAttacks[0].index })
                : setShowAttackPicker(true)
            }
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/10 text-[var(--muted)] hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
          >
            Attack
          </button>
          <button
            disabled={!canRetreat}
            onClick={() => setShowRetreatPicker(true)}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-blue-500/10 text-[var(--muted)] hover:text-blue-400 disabled:opacity-20 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
          >
            Retreat
          </button>
        </div>
        <button
          onClick={() => dispatch({ type: "NEW_TURN" })}
          className="w-full mt-2 text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)] transition-all duration-200 active:scale-[0.98]"
        >
          End Turn
        </button>
      </div>

      <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-3">
        <div className="text-[10px] text-[var(--muted)]/50 uppercase tracking-widest mb-2">
          Opponent Actions
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setShowOppPicker("active")}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/5 text-[var(--muted)] hover:text-red-300 transition-all duration-200 active:scale-[0.98]"
          >
            Opp Active
          </button>
          <button
            onClick={() => setShowOppPicker("bench")}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/5 text-[var(--muted)] hover:text-red-300 transition-all duration-200 active:scale-[0.98]"
          >
            Opp Bench
          </button>
          <button
            disabled={!player.active}
            onClick={() => setShowOppAttack(true)}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/5 text-[var(--muted)] hover:text-red-300 disabled:opacity-20 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
          >
            Opp Attack
          </button>
          <button
            onClick={() => setShowOppPicker("retreat")}
            className="text-[11px] px-2 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/5 text-[var(--muted)] hover:text-red-300 transition-all duration-200 active:scale-[0.98]"
          >
            Opp Retreat
          </button>
        </div>
      </div>

      {showAddCard && (
        <CardPicker
          title="Add card to hand"
          onSelect={(card: CardData) => {
            dispatch({ type: "ADD_TO_HAND", card });
            setShowAddCard(false);
          }}
          onClose={() => setShowAddCard(false)}
        />
      )}

      {showEnergyPicker && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 w-[300px]">
            <h3 className="text-sm font-medium text-[var(--foreground)] mb-3">Attach Energy To</h3>
            <div className="space-y-1.5">
              {player.active && (
                <button
                  className="w-full text-left text-[11px] px-3 py-2 rounded-lg bg-[var(--border)] hover:bg-[var(--border)] text-[var(--muted)] transition-colors"
                  onClick={() => {
                    dispatch({ type: "ATTACH_ENERGY", targetSlot: "active" });
                    setShowEnergyPicker(false);
                  }}
                >
                  {player.active.card.name} (Active) — {player.active.energyAttached} energy
                </button>
              )}
              {player.bench.map(
                (bp, i) =>
                  bp && (
                    <button
                      key={i}
                      className="w-full text-left text-[11px] px-3 py-2 rounded-lg bg-[var(--border)] hover:bg-[var(--border)] text-[var(--muted)] transition-colors"
                      onClick={() => {
                        dispatch({ type: "ATTACH_ENERGY", targetSlot: i });
                        setShowEnergyPicker(false);
                      }}
                    >
                      {bp.card.name} (Bench) — {bp.energyAttached} energy
                    </button>
                  ),
              )}
            </div>
            <button
              onClick={() => setShowEnergyPicker(false)}
              className="mt-3 w-full text-[11px] py-1.5 text-[var(--muted)]/50 hover:text-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showAttackPicker && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 w-[300px]">
            <h3 className="text-sm font-medium text-[var(--foreground)] mb-3">Choose Attack</h3>
            <div className="space-y-1.5">
              {affordableAttacks.map(({ attack, index }) => (
                <button
                  key={index}
                  className="w-full text-left text-[11px] px-3 py-2 rounded-lg bg-[var(--border)] hover:bg-red-500/10 text-[var(--muted)] hover:text-red-300 transition-colors"
                  onClick={() => {
                    dispatch({ type: "ATTACK", attackIndex: index });
                    setShowAttackPicker(false);
                  }}
                >
                  <span className="font-medium">{attack.name}</span>
                  {attack.damage && (
                    <span className="text-[var(--muted)]/60 ml-2">{attack.damage} dmg</span>
                  )}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowAttackPicker(false)}
              className="mt-3 w-full text-[11px] py-1.5 text-[var(--muted)]/50 hover:text-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showRetreatPicker && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 w-[300px]">
            <h3 className="text-sm font-medium text-[var(--foreground)] mb-3">Retreat To</h3>
            <div className="space-y-1.5">
              {player.bench.map(
                (bp, i) =>
                  bp && (
                    <button
                      key={i}
                      className="w-full text-left text-[11px] px-3 py-2 rounded-lg bg-[var(--border)] hover:bg-blue-500/10 text-[var(--muted)] hover:text-blue-300 transition-colors"
                      onClick={() => {
                        dispatch({ type: "RETREAT", newActiveSlot: i });
                        setShowRetreatPicker(false);
                      }}
                    >
                      {bp.card.name} — {bp.currentHp}/{bp.card.hp} HP
                    </button>
                  ),
              )}
            </div>
            <button
              onClick={() => setShowRetreatPicker(false)}
              className="mt-3 w-full text-[11px] py-1.5 text-[var(--muted)]/50 hover:text-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showOppPicker !== null && (
        <CardPicker
          pokemonOnly
          title={
            showOppPicker === "active"
              ? "Opponent's Active"
              : showOppPicker === "retreat"
                ? "Opponent Retreated To"
                : "Opponent's Bench"
          }
          onSelect={(card: CardData) => {
            if (showOppPicker === "active") {
              dispatch({ type: "OPP_PLAY_ACTIVE", card });
            } else if (showOppPicker === "retreat") {
              dispatch({ type: "OPP_RETREAT", newActiveCard: card });
            } else {
              const slot = opponent.bench.findIndex((b) => b === null);
              if (slot !== -1) {
                dispatch({ type: "OPP_PLAY_BENCH", card, slot });
              }
            }
            setShowOppPicker(null);
          }}
          onClose={() => setShowOppPicker(null)}
        />
      )}

      {showOppAttack && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-xl p-4 w-[300px]">
            <h3 className="text-sm font-medium text-[var(--foreground)] mb-3">Opponent Attack</h3>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Attack name (optional)"
                value={oppAttackName}
                onChange={(e) => setOppAttackName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--border)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--accent)]/40"
              />
              <input
                type="number"
                placeholder="Damage dealt"
                value={oppDamage}
                onChange={(e) => setOppDamage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--border)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:border-[var(--accent)]/40"
              />
              <button
                disabled={!oppDamage}
                className="w-full text-[11px] px-3 py-2 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 disabled:opacity-30 transition-colors"
                onClick={() => {
                  dispatch({
                    type: "OPP_ATTACK",
                    damage: parseInt(oppDamage) || 0,
                    attackName: oppAttackName || undefined,
                  });
                  setOppDamage("");
                  setOppAttackName("");
                  setShowOppAttack(false);
                }}
              >
                Apply Damage
              </button>
            </div>
            <button
              onClick={() => setShowOppAttack(false)}
              className="mt-3 w-full text-[11px] py-1.5 text-[var(--muted)]/50 hover:text-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
