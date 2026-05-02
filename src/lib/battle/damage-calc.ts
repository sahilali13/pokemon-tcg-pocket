import { Attack, PokemonInPlay } from "./types";
import { WEAKNESS_BONUS } from "./constants";
import { isWeakTo } from "./type-matchups";

export interface DamageResult {
  baseDamage: number;
  weaknessBonus: number;
  totalDamage: number;
  isLethal: boolean;
  effectNote: string | null;
}

export interface EffectBonus {
  bonusDamage: number;
  condition: string;
  coinFlip: boolean;
  statusInflict: string | null;
}

export function calculateDamage(
  attacker: PokemonInPlay,
  attack: Attack,
  defender: PokemonInPlay,
): DamageResult {
  const baseDamage = attack.damage ?? 0;
  const weaknessBonus = isWeakTo(defender.card.type, attacker.card.type)
    ? WEAKNESS_BONUS
    : 0;
  const totalDamage = baseDamage + weaknessBonus;

  let effectNote: string | null = null;
  if (attack.effect) {
    const parsed = parseEffectBonus(attack.effect);
    if (parsed.bonusDamage > 0) {
      const qualifier = parsed.coinFlip ? " (if heads)" : "";
      effectNote = `+${parsed.bonusDamage} ${parsed.condition}${qualifier}`;
    }
    if (parsed.statusInflict) {
      effectNote = effectNote
        ? `${effectNote}, inflicts ${parsed.statusInflict}`
        : `inflicts ${parsed.statusInflict}`;
    }
  }

  return {
    baseDamage,
    weaknessBonus,
    totalDamage,
    isLethal: totalDamage >= defender.currentHp,
    effectNote,
  };
}

export function parseEffectBonus(effect: string): EffectBonus {
  const result: EffectBonus = {
    bonusDamage: 0,
    condition: "",
    coinFlip: false,
    statusInflict: null,
  };

  const statusMatch = effect.match(
    /(?:is |are )?now (Poisoned|Burned|Asleep|Paralyzed|Confused)/i,
  );
  if (statusMatch) {
    result.statusInflict = statusMatch[1].toLowerCase();
  }

  const fixedBonusMatch = effect.match(
    /does?\s+(\d+)\s+more\s+damage/i,
  );
  if (fixedBonusMatch) {
    result.bonusDamage = parseInt(fixedBonusMatch[1]);
    result.condition = "conditional";
  }

  const coinFlipMatch = effect.match(
    /flip\s+a\s+coin.*?heads.*?(\d+)\s+more\s+damage/i,
  );
  if (coinFlipMatch) {
    result.bonusDamage = parseInt(coinFlipMatch[1]);
    result.coinFlip = true;
    result.condition = "coin flip";
  }

  const multiCoinMatch = effect.match(
    /flip\s+(\d+)\s+coins?.*?(\d+)\s+damage\s+for\s+each\s+heads/i,
  );
  if (multiCoinMatch) {
    const coins = parseInt(multiCoinMatch[1]);
    const dmgPer = parseInt(multiCoinMatch[2]);
    result.bonusDamage = Math.round((coins * dmgPer) / 2);
    result.coinFlip = true;
    result.condition = `expected from ${coins} coin flips`;
  }

  return result;
}

export function canAffordAttack(
  pokemon: PokemonInPlay,
  attack: Attack,
  energyType: string,
): boolean {
  if (attack.energy.length === 0) return true;

  const requiredSpecific = attack.energy.filter(
    (e) => e !== "Colorless",
  ).length;
  const requiredTotal = attack.energy.length;

  const specificType = attack.energy.find((e) => e !== "Colorless") ?? energyType;
  const hasMatchingType = specificType === energyType || specificType === "Colorless";

  if (!hasMatchingType && requiredSpecific > 0) return false;
  return pokemon.energyAttached >= requiredTotal;
}

export function energyTurnsNeeded(
  pokemon: PokemonInPlay,
  attack: Attack,
): number {
  const needed = attack.energy.length - pokemon.energyAttached;
  return Math.max(0, needed);
}
