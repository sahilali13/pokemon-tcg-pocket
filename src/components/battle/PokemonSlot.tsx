"use client";

import { PokemonInPlay } from "@/lib/battle/types";
import { EnergyDisplay } from "./EnergyDisplay";

const STATUS_COLORS: Record<string, string> = {
  poisoned: "bg-purple-600",
  burned: "bg-orange-500",
  asleep: "bg-blue-400",
  paralyzed: "bg-yellow-500",
  confused: "bg-pink-500",
};

function HpBar({ current, max }: { current: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const color =
    pct > 50 ? "bg-green-500" : pct > 25 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="w-full">
      <div className="flex justify-between text-[10px] text-[var(--muted)] mb-0.5">
        <span>HP</span>
        <span>
          {current}/{max}
        </span>
      </div>
      <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function PokemonSlot({
  pokemon,
  energyType,
  label,
  large,
  onClick,
  onHpChange,
  onEnergyChange,
  onRemove,
  editable,
}: {
  pokemon: PokemonInPlay;
  energyType: string;
  label?: string;
  large?: boolean;
  onClick?: () => void;
  onHpChange?: (hp: number) => void;
  onEnergyChange?: (delta: number) => void;
  onRemove?: () => void;
  editable?: boolean;
}) {
  const imgSize = large ? "w-24 h-32" : "w-16 h-22";

  return (
    <div
      className={`rounded-lg bg-[var(--card-bg)] border border-[var(--border)] p-2 ${onClick ? "cursor-pointer hover:border-[var(--accent)]" : ""} ${large ? "p-3" : ""}`}
      onClick={onClick}
    >
      {label && (
        <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider mb-1">
          {label}
        </div>
      )}
      <div className="flex gap-2">
        {pokemon.card.image_url ? (
          <img
            src={pokemon.card.image_url}
            alt={pokemon.card.name}
            className={`${imgSize} object-cover rounded`}
          />
        ) : (
          <div
            className={`${imgSize} bg-[var(--border)] rounded flex items-center justify-center text-xs text-[var(--muted)]`}
          >
            ?
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span
              className={`font-semibold truncate ${large ? "text-sm" : "text-xs"}`}
            >
              {pokemon.card.name}
            </span>
            {pokemon.card.name.toLowerCase().endsWith(" ex") && (
              <span className="text-[9px] bg-yellow-600 text-[var(--foreground)] px-1 rounded">
                EX
              </span>
            )}
            {onRemove && (
              <button
                className="text-[9px] text-[var(--muted)]/30 hover:text-red-400/60 ml-auto transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove();
                }}
              >
                remove
              </button>
            )}
          </div>
          <div className="text-[10px] text-[var(--muted)]">
            {pokemon.card.type} · {pokemon.card.stage}
          </div>
          <div className="mt-1">
            {editable && onHpChange ? (
              <div className="flex items-center gap-1">
                <button
                  className="text-[10px] px-1 bg-[var(--border)] rounded hover:bg-[var(--accent)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHpChange(Math.max(0, pokemon.currentHp - 10));
                  }}
                >
                  -
                </button>
                <HpBar current={pokemon.currentHp} max={pokemon.card.hp} />
                <button
                  className="text-[10px] px-1 bg-[var(--border)] rounded hover:bg-[var(--accent)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHpChange(
                      Math.min(pokemon.card.hp, pokemon.currentHp + 10),
                    );
                  }}
                >
                  +
                </button>
              </div>
            ) : (
              <HpBar current={pokemon.currentHp} max={pokemon.card.hp} />
            )}
          </div>
          <div className="flex items-center justify-between mt-1">
            <EnergyDisplay
              count={pokemon.energyAttached}
              type={energyType}
              size={large ? "md" : "sm"}
            />
            {editable && onEnergyChange && (
              <div className="flex gap-0.5">
                <button
                  className="text-[10px] px-1 bg-[var(--border)] rounded hover:bg-[var(--accent)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEnergyChange(-1);
                  }}
                >
                  -
                </button>
                <button
                  className="text-[10px] px-1 bg-[var(--border)] rounded hover:bg-[var(--accent)]"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEnergyChange(1);
                  }}
                >
                  +
                </button>
              </div>
            )}
          </div>
          {pokemon.status && (
            <span
              className={`inline-block text-[9px] text-[var(--foreground)] px-1.5 py-0.5 rounded mt-1 ${STATUS_COLORS[pokemon.status]}`}
            >
              {pokemon.status}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptySlot({
  label,
  onClick,
}: {
  label?: string;
  onClick?: () => void;
}) {
  return (
    <div
      className={`rounded-lg border-2 border-dashed border-[var(--border)] p-3 flex items-center justify-center min-h-[80px] ${onClick ? "cursor-pointer hover:border-[var(--accent)] hover:bg-[var(--accent)]/5" : ""}`}
      onClick={onClick}
    >
      <span className="text-xs text-[var(--muted)]">
        {label ?? "+ Add Pokemon"}
      </span>
    </div>
  );
}
