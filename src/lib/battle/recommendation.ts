import { GameState, Recommendation, PokemonInPlay, GameAction } from "./types";
import {
  calculateDamage,
  canAffordAttack,
  energyTurnsNeeded,
} from "./damage-calc";
import { isWeakTo } from "./type-matchups";
import {
  EX_KO_POINTS,
  REGULAR_KO_POINTS,
  WEAKNESS_BONUS,
} from "./constants";

function isEx(name: string): boolean {
  return name.toLowerCase().endsWith(" ex");
}

function allPlayerPokemon(state: GameState): { slot: "active" | number; pokemon: PokemonInPlay }[] {
  const result: { slot: "active" | number; pokemon: PokemonInPlay }[] = [];
  if (state.player.active) result.push({ slot: "active", pokemon: state.player.active });
  state.player.bench.forEach((p, i) => {
    if (p) result.push({ slot: i, pokemon: p });
  });
  return result;
}

function evaluateAttacks(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  const active = state.player.active;
  const oppActive = state.opponent.active;
  if (!active || !oppActive) return recs;

  active.card.attacks.forEach((attack, idx) => {
    const affordable = canAffordAttack(active, attack, state.player.energyType);
    if (!affordable) {
      const turns = energyTurnsNeeded(active, attack);
      if (turns <= 2 && attack.damage && attack.damage > 0) {
        recs.push({
          action: `${attack.name} (need ${turns} more energy)`,
          reasoning: `${attack.name} deals ${attack.damage} damage but needs ${turns} more turn${turns > 1 ? "s" : ""} of energy`,
          priority: "low",
          category: "attack",
          score: 10,
        });
      }
      return;
    }

    const dmg = calculateDamage(active, attack, oppActive);
    let score = dmg.totalDamage;

    if (dmg.isLethal) {
      const koPoints = isEx(oppActive.card.name) ? EX_KO_POINTS : REGULAR_KO_POINTS;
      score += koPoints === 2 ? 50 : 30;
    }

    const oppCanKoUs = canOpponentKo(state, active);
    if (oppCanKoUs && !dmg.isLethal) {
      score -= 15;
    }

    const weaknessNote = dmg.weaknessBonus > 0 ? ` + ${WEAKNESS_BONUS} weakness` : "";
    const koNote = dmg.isLethal
      ? ` → KO${isEx(oppActive.card.name) ? " (ex, +2 points)" : " (+1 point)"}`
      : ` (${oppActive.currentHp - dmg.totalDamage} HP left)`;
    const effectNote = dmg.effectNote ? `. ${dmg.effectNote}` : "";

    recs.push({
      action: `attack with ${attack.name}`,
      reasoning: `${dmg.baseDamage}${weaknessNote} = ${dmg.totalDamage} damage${koNote}${effectNote}`,
      priority: dmg.isLethal ? "critical" : "high",
      category: "attack",
      score,
      autoAction: { type: "ATTACK", attackIndex: idx },
    });
  });

  return recs;
}

function evaluateRetreat(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  const active = state.player.active;
  const oppActive = state.opponent.active;
  if (!active || !oppActive || state.player.retreatedThisTurn) return recs;

  const retreatCost = active.card.retreat_cost ?? 0;
  if (active.energyAttached < retreatCost) return recs;

  state.player.bench.forEach((benchPoke, slotIdx) => {
    if (!benchPoke) return;

    let reason = "";
    let score = 0;

    const bestActiveAtk = active.card.attacks.find((a) =>
      canAffordAttack(active, a, state.player.energyType),
    );
    const bestBenchAtk = benchPoke.card.attacks.find((a) =>
      canAffordAttack(benchPoke, a, state.player.energyType),
    );

    if (bestBenchAtk && bestBenchAtk.damage) {
      const benchDmg = calculateDamage(benchPoke, bestBenchAtk, oppActive);
      const activeDmg = bestActiveAtk
        ? calculateDamage(active, bestActiveAtk, oppActive)
        : null;

      if (benchDmg.isLethal && (!activeDmg || !activeDmg.isLethal)) {
        score = 80;
        reason = `${benchPoke.card.name} can KO ${oppActive.card.name} with ${bestBenchAtk.name} (${benchDmg.totalDamage} damage)`;
      } else if (
        activeDmg &&
        benchDmg.totalDamage > activeDmg.totalDamage + 20
      ) {
        score = 40;
        reason = `${benchPoke.card.name} deals ${benchDmg.totalDamage} vs ${activeDmg.totalDamage} from ${active.card.name}`;
      }
    }

    if (canOpponentKo(state, active) && !canOpponentKo(state, benchPoke)) {
      score += 30;
      reason += reason
        ? `. also ${active.card.name} is in KO range`
        : `${active.card.name} is in KO range, ${benchPoke.card.name} is safer`;
    }

    if (score > 0) {
      recs.push({
        action: `retreat to ${benchPoke.card.name}`,
        reasoning: `${reason} (retreat cost: ${retreatCost} energy)`,
        priority: score >= 70 ? "high" : "medium",
        category: "retreat",
        score,
        autoAction: { type: "RETREAT", newActiveSlot: slotIdx },
      });
    }
  });

  return recs;
}

function evaluateEnergy(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  if (state.player.energyAttachedThisTurn) return recs;

  const candidates = allPlayerPokemon(state);
  const oppActive = state.opponent.active;

  for (const { slot, pokemon } of candidates) {
    let score = 0;
    let reason = "";

    for (const attack of pokemon.card.attacks) {
      const turnsNeeded = energyTurnsNeeded(pokemon, attack);
      if (turnsNeeded === 1 && attack.damage && attack.damage > 0) {
        const dmgPreview = oppActive
          ? calculateDamage(pokemon, attack, oppActive).totalDamage
          : attack.damage;
        score = 70;
        reason = `1 energy away from ${attack.name} (${dmgPreview} damage)`;
        if (oppActive) {
          const dmg = calculateDamage(pokemon, attack, oppActive);
          if (dmg.isLethal) {
            score = 90;
            reason = `1 energy away from KO with ${attack.name} (${dmg.totalDamage} damage)`;
          }
        }
        break;
      } else if (turnsNeeded > 0 && attack.damage && attack.damage >= 60) {
        const currentScore = 50 - turnsNeeded * 5;
        if (currentScore > score) {
          score = currentScore;
          reason = `needs ${turnsNeeded} energy for ${attack.name} (${attack.damage} damage)`;
        }
      }
    }

    if (slot === "active" && score < 50) {
      score = Math.max(score, 35);
      reason = reason || "active pokemon benefits from more energy options";
    }

    if (score > 0) {
      recs.push({
        action: `attach energy to ${pokemon.card.name}${slot !== "active" ? " (bench)" : ""}`,
        reasoning: reason,
        priority: score >= 70 ? "high" : "medium",
        category: "energy",
        score,
        autoAction: { type: "ATTACH_ENERGY", targetSlot: slot },
      });
    }
  }

  return recs;
}

function evaluateEvolutions(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  const pokemonInPlay = allPlayerPokemon(state);

  for (const evoCard of state.player.hand) {
    if (evoCard.stage !== "Stage 1" && evoCard.stage !== "Stage 2") continue;

    for (const { slot, pokemon } of pokemonInPlay) {
      if (pokemon.turnsInPlay < 1) continue;

      const isValidTarget =
        (evoCard.stage === "Stage 1" && pokemon.card.stage === "Basic") ||
        (evoCard.stage === "Stage 2" && pokemon.card.stage === "Stage 1");
      if (!isValidTarget) continue;

      const nameMatch =
        evoCard.name.includes(pokemon.card.name) ||
        pokemon.card.name.includes(evoCard.name.split(" ")[0]);
      if (!nameMatch && evoCard.name.split(" ")[0] !== pokemon.card.name.split(" ")[0]) continue;

      const hpGain = evoCard.hp - pokemon.card.hp;
      let score = 40 + hpGain / 5;
      let reason = `+${hpGain} HP (${pokemon.card.hp} → ${evoCard.hp})`;

      const bestNewAttack = evoCard.attacks.reduce(
        (best, a) => ((a.damage ?? 0) > (best?.damage ?? 0) ? a : best),
        evoCard.attacks[0],
      );
      if (bestNewAttack && (bestNewAttack.damage ?? 0) > 0) {
        reason += `. unlocks ${bestNewAttack.name} (${bestNewAttack.damage} damage)`;
        score += (bestNewAttack.damage ?? 0) / 3;
      }

      recs.push({
        action: `evolve ${pokemon.card.name} into ${evoCard.name}`,
        reasoning: reason,
        priority: score >= 60 ? "high" : "medium",
        category: "evolve",
        score,
        autoAction: {
          type: "EVOLVE_POKEMON",
          targetSlot: slot,
          cardId: evoCard.id,
        },
      });
    }
  }

  return recs;
}

const KNOWN_TRAINERS: Record<string, { effect: string; scoreFn: (state: GameState) => number }> = {
  "Professor's Research": {
    effect: "draw 2 cards",
    scoreFn: (s) => (s.player.hand.length <= 2 ? 60 : 30),
  },
  "Potion": {
    effect: "heal 20 HP",
    scoreFn: (s) =>
      s.player.active && s.player.active.currentHp < s.player.active.card.hp
        ? 40
        : 5,
  },
  "X Speed": {
    effect: "reduce retreat cost to 0 this turn",
    scoreFn: () => 20,
  },
  "Poke Ball": {
    effect: "search deck for a pokemon",
    scoreFn: (s) => (s.player.bench.filter((b) => b === null).length > 0 ? 45 : 15),
  },
  "Sabrina": {
    effect: "switch opponent's active with a bench pokemon",
    scoreFn: (s) => {
      if (!s.opponent.active) return 0;
      const oppBench = s.opponent.bench.filter((b) => b !== null);
      if (oppBench.length === 0) return 0;
      const weaker = oppBench.some(
        (b) => b!.currentHp < s.opponent.active!.currentHp,
      );
      return weaker ? 55 : 25;
    },
  },
  "Giovanni": {
    effect: "+10 damage this turn",
    scoreFn: (s) => (s.player.active ? 35 : 0),
  },
};

function evaluateTrainers(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];

  for (const card of state.player.hand) {
    const trainerTypes = ["Supporter", "Item", "Stadium", "Pokemon Tool"];
    if (!trainerTypes.includes(card.type)) continue;

    if (card.type === "Supporter" && state.player.supporterPlayedThisTurn)
      continue;

    const known = KNOWN_TRAINERS[card.name];
    if (known) {
      const score = known.scoreFn(state);
      if (score > 10) {
        recs.push({
          action: `play ${card.name}`,
          reasoning: known.effect,
          priority: score >= 50 ? "high" : score >= 30 ? "medium" : "low",
          category: "trainer",
          score,
          autoAction: { type: "PLAY_TRAINER", cardId: card.id },
        });
      }
    } else {
      recs.push({
        action: `play ${card.name}`,
        reasoning: `${card.type} card (effect not analyzed)`,
        priority: "low",
        category: "trainer",
        score: 15,
        autoAction: { type: "PLAY_TRAINER", cardId: card.id },
      });
    }
  }

  return recs;
}

function evaluateThreats(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  const active = state.player.active;
  const oppActive = state.opponent.active;
  if (!active || !oppActive) return recs;

  const energyNextTurn = oppActive.energyAttached + 1;

  for (const attack of oppActive.card.attacks) {
    if (attack.energy.length > energyNextTurn) continue;
    if (!attack.damage || attack.damage === 0) continue;

    const baseDmg = attack.damage;
    const weakness = isWeakTo(active.card.type, oppActive.card.type) ? WEAKNESS_BONUS : 0;
    const totalDmg = baseDmg + weakness;

    if (totalDmg >= active.currentHp) {
      const weakNote = weakness > 0 ? ` + ${weakness} weakness` : "";
      recs.push({
        action: `threat: ${oppActive.card.name} can KO next turn`,
        reasoning: `${attack.name} deals ${baseDmg}${weakNote} = ${totalDmg} damage, your ${active.card.name} has ${active.currentHp} HP`,
        priority: "critical",
        category: "threat",
        score: 95,
      });
      break;
    }
  }

  return recs;
}

function evaluatePromotion(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  if (state.player.active) return recs;

  const oppActive = state.opponent.active;

  state.player.bench.forEach((benchPoke, idx) => {
    if (!benchPoke) return;

    let score = 50;
    let reason = `${benchPoke.card.name}: ${benchPoke.currentHp} HP`;

    if (oppActive) {
      const bestAtk = benchPoke.card.attacks.find(
        (a) => a.damage && canAffordAttack(benchPoke, a, state.player.energyType),
      );
      if (bestAtk) {
        const dmg = calculateDamage(benchPoke, bestAtk, oppActive);
        reason += `, can deal ${dmg.totalDamage} damage`;
        score += dmg.totalDamage / 2;
        if (dmg.isLethal) {
          score += 30;
          reason += " (KO!)";
        }
      }

      if (isWeakTo(benchPoke.card.type, oppActive.card.type)) {
        score -= 20;
        reason += " (weak to opponent)";
      }
    }

    score += benchPoke.currentHp / 10;

    recs.push({
      action: `promote ${benchPoke.card.name}`,
      reasoning: reason,
      priority: "critical",
      category: "promote",
      score,
      autoAction: { type: "PROMOTE_POKEMON", side: "player", benchSlot: idx },
    });
  });

  return recs;
}

function evaluatePlayFromHand(state: GameState): Recommendation[] {
  const recs: Recommendation[] = [];
  const trainerTypes = ["Supporter", "Item", "Stadium", "Pokemon Tool"];
  const hasActive = state.player.active !== null;
  const emptyBenchSlots = state.player.bench.filter((b) => b === null).length;

  for (const card of state.player.hand) {
    if (trainerTypes.includes(card.type)) continue;
    if (card.stage !== "Basic") continue;

    if (!hasActive) {
      let score = 70;
      let reason = `${card.hp} HP`;
      const bestAtk = card.attacks.reduce(
        (best, a) => ((a.damage ?? 0) > (best?.damage ?? 0) ? a : best),
        card.attacks[0],
      );
      if (bestAtk && bestAtk.damage) {
        reason += `, ${bestAtk.name} (${bestAtk.damage} dmg)`;
        score += bestAtk.damage / 5;
      }
      if (card.name.toLowerCase().endsWith(" ex")) {
        reason += " — ex gives 2 points if KO'd";
        score -= 10;
      }
      recs.push({
        action: `play ${card.name} as active`,
        reasoning: reason,
        priority: "critical",
        category: "promote",
        score,
        autoAction: { type: "PLAY_POKEMON_ACTIVE", cardId: card.id },
      });
    } else if (emptyBenchSlots > 0) {
      let score = 30;
      let reason = `${card.hp} HP, setup for later`;
      const bestAtk = card.attacks.reduce(
        (best, a) => ((a.damage ?? 0) > (best?.damage ?? 0) ? a : best),
        card.attacks[0],
      );
      if (bestAtk && bestAtk.damage) {
        reason += `, has ${bestAtk.name} (${bestAtk.damage} dmg)`;
        score += bestAtk.damage / 10;
      }
      recs.push({
        action: `bench ${card.name}`,
        reasoning: reason,
        priority: "medium",
        category: "promote",
        score,
        autoAction: { type: "PLAY_POKEMON_BENCH", cardId: card.id },
      });
    }
  }

  return recs;
}

function canOpponentKo(
  state: GameState,
  target: PokemonInPlay,
): boolean {
  const oppActive = state.opponent.active;
  if (!oppActive) return false;

  const energyNextTurn = oppActive.energyAttached + 1;

  return oppActive.card.attacks.some((attack) => {
    if (attack.energy.length > energyNextTurn) return false;
    if (!attack.damage) return false;
    const weakness = isWeakTo(target.card.type, oppActive.card.type) ? WEAKNESS_BONUS : 0;
    return attack.damage + weakness >= target.currentHp;
  });
}

export function generateRecommendations(state: GameState): Recommendation[] {
  if (state.phase !== "playing") return [];

  const isPlayerTurn = state.currentTurnPlayer === "player";
  const recs: Recommendation[] = [];

  recs.push(...evaluateThreats(state));
  recs.push(...evaluatePlayFromHand(state));

  if (!state.player.active) {
    recs.push(...evaluatePromotion(state));
    return recs.sort((a, b) => b.score - a.score);
  }

  if (isPlayerTurn) {
    recs.push(...evaluateAttacks(state));
    recs.push(...evaluateRetreat(state));
    recs.push(...evaluateEnergy(state));
    recs.push(...evaluateEvolutions(state));
    recs.push(...evaluateTrainers(state));
  }

  return recs.sort((a, b) => b.score - a.score);
}
