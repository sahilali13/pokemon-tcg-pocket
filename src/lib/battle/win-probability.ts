import { GameState, PokemonInPlay } from "./types";
import { WIN_POINTS } from "./constants";
import { isWeakTo } from "./type-matchups";

function countPokemon(
  active: PokemonInPlay | null,
  bench: (PokemonInPlay | null)[],
): number {
  let count = active ? 1 : 0;
  for (const b of bench) {
    if (b) count++;
  }
  return count;
}

function totalHp(
  active: PokemonInPlay | null,
  bench: (PokemonInPlay | null)[],
): number {
  let hp = active ? active.currentHp : 0;
  for (const b of bench) {
    if (b) hp += b.currentHp;
  }
  return hp;
}

function totalEnergy(
  active: PokemonInPlay | null,
  bench: (PokemonInPlay | null)[],
): number {
  let e = active ? active.energyAttached : 0;
  for (const b of bench) {
    if (b) e += b.energyAttached;
  }
  return e;
}

export function calculateWinProbability(state: GameState): number {
  if (state.phase === "finished") {
    return state.winner === "player" ? 100 : 0;
  }

  const prizeWeight = 0.35;
  const boardWeight = 0.25;
  const hpWeight = 0.2;
  const energyWeight = 0.1;
  const handWeight = 0.05;
  const typeWeight = 0.05;

  const pPoints = state.player.prizePoints;
  const oPoints = state.opponent.prizePoints;
  const prizeScore =
    pPoints === oPoints
      ? 0.5
      : pPoints > oPoints
        ? 0.5 + ((pPoints - oPoints) / WIN_POINTS) * 0.5
        : 0.5 - ((oPoints - pPoints) / WIN_POINTS) * 0.5;

  const pCount = countPokemon(state.player.active, state.player.bench);
  const oCount = countPokemon(state.opponent.active, state.opponent.bench);
  const totalCount = pCount + oCount || 1;
  const boardScore = pCount / totalCount;

  const pHp = totalHp(state.player.active, state.player.bench);
  const oHp = totalHp(state.opponent.active, state.opponent.bench);
  const totalHpAll = pHp + oHp || 1;
  const hpScore = pHp / totalHpAll;

  const pEnergy = totalEnergy(state.player.active, state.player.bench);
  const oEnergy = totalEnergy(state.opponent.active, state.opponent.bench);
  const totalE = pEnergy + oEnergy || 1;
  const energyScore = pEnergy / totalE;

  const handScore = Math.min(state.player.hand.length / 5, 1) * 0.7 + 0.15;

  let typeScore = 0.5;
  if (state.player.active && state.opponent.active) {
    const playerHitsWeakness = isWeakTo(
      state.opponent.active.card.type,
      state.player.active.card.type,
    );
    const oppHitsWeakness = isWeakTo(
      state.player.active.card.type,
      state.opponent.active.card.type,
    );
    if (playerHitsWeakness && !oppHitsWeakness) typeScore = 0.7;
    else if (!playerHitsWeakness && oppHitsWeakness) typeScore = 0.3;
    else if (playerHitsWeakness && oppHitsWeakness) typeScore = 0.5;
  }

  const raw =
    prizeScore * prizeWeight +
    boardScore * boardWeight +
    hpScore * hpWeight +
    energyScore * energyWeight +
    handScore * handWeight +
    typeScore * typeWeight;

  return Math.round(Math.max(5, Math.min(95, raw * 100)));
}
