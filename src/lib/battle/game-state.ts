import {
  GameState,
  GameAction,
  PlayerBoard,
  OpponentBoard,
  CardData,
  PokemonInPlay,
  ActionLogEntry,
} from "./types";
import {
  MAX_BENCH,
  OPENING_HAND_SIZE,
  EX_KO_POINTS,
  REGULAR_KO_POINTS,
  WIN_POINTS,
} from "./constants";

function isEx(card: CardData): boolean {
  return card.name.toLowerCase().endsWith(" ex") || card.stage === "ex";
}

function log(
  state: GameState,
  actor: "player" | "opponent",
  action: string,
): ActionLogEntry {
  return {
    turn: state.turnNumber,
    actor,
    action,
    timestamp: Date.now(),
  };
}

function getPokemon(
  board: PlayerBoard | OpponentBoard,
  slot: "active" | number,
): PokemonInPlay | null {
  return slot === "active" ? board.active : board.bench[slot] ?? null;
}

function setPokemon(
  board: PlayerBoard | OpponentBoard,
  slot: "active" | number,
  pokemon: PokemonInPlay | null,
) {
  if (slot === "active") {
    board.active = pokemon;
  } else {
    board.bench[slot] = pokemon;
  }
}

function findFirstEmptyBench(
  board: PlayerBoard | OpponentBoard,
): number | null {
  for (let i = 0; i < MAX_BENCH; i++) {
    if (!board.bench[i]) return i;
  }
  return null;
}

function inferEnergyType(cards: CardData[]): string {
  const typeCounts: Record<string, number> = {};
  for (const card of cards) {
    if (
      card.type &&
      !["Supporter", "Item", "Stadium", "Pokemon Tool"].includes(card.type)
    ) {
      typeCounts[card.type] = (typeCounts[card.type] ?? 0) + 1;
    }
  }
  let maxType = "Colorless";
  let maxCount = 0;
  for (const [type, count] of Object.entries(typeCounts)) {
    if (count > maxCount) {
      maxType = type;
      maxCount = count;
    }
  }
  return maxType;
}

export function createInitialState(
  playerGoesFirst: boolean,
): GameState {
  const player: PlayerBoard = {
    active: null,
    bench: [null, null, null],
    hand: [],
    deck: [],
    discard: [],
    prizePoints: 0,
    energyType: "Colorless",
    supporterPlayedThisTurn: false,
    energyAttachedThisTurn: false,
    retreatedThisTurn: false,
  };

  const opponent: OpponentBoard = {
    active: null,
    bench: [null, null, null],
    prizePoints: 0,
    estimatedEnergyType: null,
  };

  return {
    player,
    opponent,
    turnNumber: 1,
    playerGoesFirst,
    currentTurnPlayer: playerGoesFirst ? "player" : "opponent",
    phase: "playing",
    winner: null,
    actionLog: [],
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  const s: GameState = JSON.parse(JSON.stringify(state));

  switch (action.type) {
    case "ADD_TO_HAND": {
      s.player.hand.push(action.card);
      s.player.energyType = inferEnergyType([
        ...s.player.hand,
        ...(s.player.active ? [s.player.active.card] : []),
        ...s.player.bench.filter(Boolean).map((b) => b!.card),
      ]);
      s.actionLog.push(log(s, "player", `added ${action.card.name} to hand`));
      break;
    }

    case "REMOVE_FROM_PLAY": {
      const pokemon = getPokemon(s.player, action.slot);
      if (!pokemon) break;
      s.player.hand.push(pokemon.card);
      setPokemon(s.player, action.slot, null);
      s.actionLog.push(log(s, "player", `returned ${pokemon.card.name} to hand`));
      break;
    }

    case "DRAW_CARD": {
      const idx = s.player.deck.findIndex((c) => c.id === action.cardId);
      if (idx === -1) break;
      const [card] = s.player.deck.splice(idx, 1);
      s.player.hand.push(card);
      s.actionLog.push(log(s, "player", `drew ${card.name}`));
      break;
    }

    case "PLAY_POKEMON_ACTIVE": {
      const idx = s.player.hand.findIndex((c) => c.id === action.cardId);
      if (idx === -1 || s.player.active) break;
      const [card] = s.player.hand.splice(idx, 1);
      s.player.active = {
        card,
        currentHp: card.hp,
        energyAttached: 0,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: null,
      };
      s.actionLog.push(log(s, "player", `played ${card.name} as active`));
      break;
    }

    case "PLAY_POKEMON_BENCH": {
      const idx = s.player.hand.findIndex((c) => c.id === action.cardId);
      if (idx === -1) break;
      const benchSlot = findFirstEmptyBench(s.player);
      if (benchSlot === null) break;
      const [card] = s.player.hand.splice(idx, 1);
      s.player.bench[benchSlot] = {
        card,
        currentHp: card.hp,
        energyAttached: 0,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: null,
      };
      s.actionLog.push(log(s, "player", `benched ${card.name}`));
      break;
    }

    case "EVOLVE_POKEMON": {
      const handIdx = s.player.hand.findIndex(
        (c) => c.id === action.cardId,
      );
      if (handIdx === -1) break;
      const target = getPokemon(s.player, action.targetSlot);
      if (!target || target.turnsInPlay < 1) break;
      const [evoCard] = s.player.hand.splice(handIdx, 1);
      const hpGain = evoCard.hp - target.card.hp;
      const newHp = Math.min(target.currentHp + hpGain, evoCard.hp);
      setPokemon(s.player, action.targetSlot, {
        card: evoCard,
        currentHp: Math.max(newHp, 1),
        energyAttached: target.energyAttached,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: target.card.id,
      });
      s.actionLog.push(
        log(
          s,
          "player",
          `evolved ${target.card.name} into ${evoCard.name}`,
        ),
      );
      break;
    }

    case "ATTACH_ENERGY": {
      if (s.player.energyAttachedThisTurn) break;
      const target = getPokemon(s.player, action.targetSlot);
      if (!target) break;
      target.energyAttached++;
      s.player.energyAttachedThisTurn = true;
      s.actionLog.push(
        log(s, "player", `attached energy to ${target.card.name}`),
      );
      break;
    }

    case "PLAY_TRAINER": {
      const idx = s.player.hand.findIndex((c) => c.id === action.cardId);
      if (idx === -1) break;
      const [card] = s.player.hand.splice(idx, 1);
      const isSupporter = card.type === "Supporter";
      if (isSupporter && s.player.supporterPlayedThisTurn) break;
      s.player.discard.push(card);
      if (isSupporter) s.player.supporterPlayedThisTurn = true;
      s.actionLog.push(log(s, "player", `played ${card.name}`));
      break;
    }

    case "ATTACK": {
      if (!s.player.active || !s.opponent.active) break;
      const attack = s.player.active.card.attacks[action.attackIndex];
      if (!attack) break;
      const baseDmg = attack.damage ?? 0;
      const { isWeakTo: weak } = await_free_isWeakTo(
        s.opponent.active.card.type,
        s.player.active.card.type,
      );
      const totalDmg = baseDmg + (weak ? 20 : 0);
      s.opponent.active.currentHp -= totalDmg;
      s.actionLog.push(
        log(
          s,
          "player",
          `${s.player.active.card.name} used ${attack.name} for ${totalDmg} damage`,
        ),
      );
      if (s.opponent.active.currentHp <= 0) {
        const points = isEx(s.opponent.active.card)
          ? EX_KO_POINTS
          : REGULAR_KO_POINTS;
        s.player.prizePoints += points;
        s.actionLog.push(
          log(
            s,
            "player",
            `KO'd ${s.opponent.active.card.name} (+${points} point${points > 1 ? "s" : ""})`,
          ),
        );
        s.opponent.active = null;
        if (s.player.prizePoints >= WIN_POINTS) {
          s.phase = "finished";
          s.winner = "player";
        }
      }
      break;
    }

    case "RETREAT": {
      if (s.player.retreatedThisTurn || !s.player.active) break;
      const benchPokemon = s.player.bench[action.newActiveSlot];
      if (!benchPokemon) break;
      const cost = s.player.active.card.retreat_cost ?? 0;
      if (s.player.active.energyAttached < cost) break;
      s.player.active.energyAttached -= cost;
      s.player.active.status = null;
      s.player.bench[action.newActiveSlot] = s.player.active;
      s.player.active = benchPokemon;
      s.player.retreatedThisTurn = true;
      s.actionLog.push(
        log(
          s,
          "player",
          `retreated to ${benchPokemon.card.name}`,
        ),
      );
      break;
    }

    case "OPP_PLAY_ACTIVE": {
      s.opponent.active = {
        card: action.card,
        currentHp: action.card.hp,
        energyAttached: 0,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: null,
      };
      if (!s.opponent.estimatedEnergyType) {
        s.opponent.estimatedEnergyType = action.card.type;
      }
      s.actionLog.push(
        log(s, "opponent", `played ${action.card.name} as active`),
      );
      break;
    }

    case "OPP_PLAY_BENCH": {
      const slot =
        action.slot ?? findFirstEmptyBench(s.opponent) ?? action.slot;
      if (slot === null || slot === undefined) break;
      s.opponent.bench[slot] = {
        card: action.card,
        currentHp: action.card.hp,
        energyAttached: 0,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: null,
      };
      s.actionLog.push(
        log(s, "opponent", `benched ${action.card.name}`),
      );
      break;
    }

    case "OPP_ATTACH_ENERGY": {
      const target = getPokemon(s.opponent, action.targetSlot);
      if (!target) break;
      target.energyAttached++;
      s.actionLog.push(
        log(s, "opponent", `attached energy to ${target.card.name}`),
      );
      break;
    }

    case "OPP_ATTACK": {
      if (!s.player.active) break;
      s.player.active.currentHp -= action.damage;
      const atkName = action.attackName ?? "an attack";
      s.actionLog.push(
        log(
          s,
          "opponent",
          `used ${atkName} for ${action.damage} damage`,
        ),
      );
      if (s.player.active.currentHp <= 0) {
        const points = isEx(s.player.active.card)
          ? EX_KO_POINTS
          : REGULAR_KO_POINTS;
        s.opponent.prizePoints += points;
        s.actionLog.push(
          log(
            s,
            "opponent",
            `KO'd ${s.player.active.card.name} (+${points} point${points > 1 ? "s" : ""})`,
          ),
        );
        s.player.discard.push(s.player.active.card);
        s.player.active = null;
        if (s.opponent.prizePoints >= WIN_POINTS) {
          s.phase = "finished";
          s.winner = "opponent";
        }
      }
      break;
    }

    case "OPP_RETREAT": {
      if (!s.opponent.active) break;
      const emptySlot = findFirstEmptyBench(s.opponent);
      if (emptySlot !== null) {
        s.opponent.active.status = null;
        s.opponent.bench[emptySlot] = s.opponent.active;
      }
      s.opponent.active = {
        card: action.newActiveCard,
        currentHp: action.newActiveCard.hp,
        energyAttached: 0,
        status: null,
        turnsInPlay: 0,
        evolvedFrom: null,
      };
      s.actionLog.push(
        log(
          s,
          "opponent",
          `retreated to ${action.newActiveCard.name}`,
        ),
      );
      break;
    }

    case "OPP_PLAY_TRAINER": {
      s.actionLog.push(
        log(s, "opponent", `played ${action.cardName}`),
      );
      break;
    }

    case "KO_POKEMON": {
      const board =
        action.side === "player" ? s.player : s.opponent;
      const otherSide =
        action.side === "player" ? s.opponent : s.player;
      const pokemon = getPokemon(board, action.slot);
      if (!pokemon) break;
      const points = isEx(pokemon.card)
        ? EX_KO_POINTS
        : REGULAR_KO_POINTS;
      if ("discard" in otherSide) {
        (otherSide as PlayerBoard).prizePoints += points;
      } else {
        otherSide.prizePoints += points;
      }
      setPokemon(board, action.slot, null);
      s.actionLog.push(
        log(
          s,
          action.side === "player" ? "opponent" : "player",
          `KO'd ${pokemon.card.name} (+${points} point${points > 1 ? "s" : ""})`,
        ),
      );
      if (otherSide.prizePoints >= WIN_POINTS) {
        s.phase = "finished";
        s.winner = action.side === "player" ? "opponent" : "player";
      }
      break;
    }

    case "PROMOTE_POKEMON": {
      const board =
        action.side === "player" ? s.player : s.opponent;
      if (board.active) break;
      const benchPokemon = board.bench[action.benchSlot];
      if (!benchPokemon) break;
      board.active = benchPokemon;
      board.bench[action.benchSlot] = null;
      s.actionLog.push(
        log(
          s,
          action.side,
          `promoted ${benchPokemon.card.name} to active`,
        ),
      );
      break;
    }

    case "SET_STATUS": {
      const board =
        action.side === "player" ? s.player : s.opponent;
      const target = getPokemon(board, action.slot);
      if (!target) break;
      target.status = action.status;
      if (action.status) {
        s.actionLog.push(
          log(s, action.side === "player" ? "opponent" : "player", `${target.card.name} is now ${action.status}`),
        );
      }
      break;
    }

    case "SET_HP": {
      const board =
        action.side === "player" ? s.player : s.opponent;
      const target = getPokemon(board, action.slot);
      if (!target) break;
      target.currentHp = Math.max(0, Math.min(action.hp, target.card.hp));
      break;
    }

    case "NEW_TURN": {
      s.turnNumber++;
      s.currentTurnPlayer =
        s.currentTurnPlayer === "player" ? "opponent" : "player";
      if (s.currentTurnPlayer === "player") {
        s.player.supporterPlayedThisTurn = false;
        s.player.energyAttachedThisTurn = false;
        s.player.retreatedThisTurn = false;
        if (s.player.active) s.player.active.turnsInPlay++;
        for (const bp of s.player.bench) {
          if (bp) bp.turnsInPlay++;
        }
      }
      if (s.currentTurnPlayer === "opponent") {
        if (s.opponent.active) s.opponent.active.turnsInPlay++;
        for (const bp of s.opponent.bench) {
          if (bp) bp.turnsInPlay++;
        }
      }
      s.actionLog.push(
        log(
          s,
          s.currentTurnPlayer,
          `turn ${s.turnNumber} (${s.currentTurnPlayer}'s turn)`,
        ),
      );
      break;
    }

    case "END_GAME": {
      s.phase = "finished";
      s.winner = action.winner;
      s.actionLog.push(
        log(s, action.winner, `won the game!`),
      );
      break;
    }
  }

  return s;
}

function await_free_isWeakTo(
  defenderType: string,
  attackerType: string,
): { isWeakTo: boolean } {
  const map: Record<string, string> = {
    Fire: "Water",
    Water: "Lightning",
    Grass: "Fire",
    Lightning: "Fighting",
    Psychic: "Darkness",
    Fighting: "Psychic",
    Darkness: "Fighting",
    Metal: "Fire",
    Dragon: "Water",
    Colorless: "Fighting",
  };
  return { isWeakTo: map[defenderType] === attackerType };
}
