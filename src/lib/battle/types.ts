export interface Attack {
  name: string;
  energy: string[];
  damage: number | null;
  effect: string | null;
}

export interface CardData {
  id: string;
  name: string;
  type: string;
  hp: number;
  stage: string;
  attacks: Attack[];
  retreat_cost: number;
  image_url: string | null;
  rarity: string | null;
}

export type StatusCondition =
  | "poisoned"
  | "burned"
  | "asleep"
  | "paralyzed"
  | "confused";

export interface PokemonInPlay {
  card: CardData;
  currentHp: number;
  energyAttached: number;
  status: StatusCondition | null;
  turnsInPlay: number;
  evolvedFrom: string | null;
}

export interface PlayerBoard {
  active: PokemonInPlay | null;
  bench: (PokemonInPlay | null)[];
  hand: CardData[];
  deck: CardData[];
  discard: CardData[];
  prizePoints: number;
  energyType: string;
  supporterPlayedThisTurn: boolean;
  energyAttachedThisTurn: boolean;
  retreatedThisTurn: boolean;
}

export interface OpponentBoard {
  active: PokemonInPlay | null;
  bench: (PokemonInPlay | null)[];
  prizePoints: number;
  estimatedEnergyType: string | null;
}

export interface ActionLogEntry {
  turn: number;
  actor: "player" | "opponent";
  action: string;
  timestamp: number;
}

export interface GameState {
  player: PlayerBoard;
  opponent: OpponentBoard;
  turnNumber: number;
  playerGoesFirst: boolean;
  currentTurnPlayer: "player" | "opponent";
  phase: "setup" | "playing" | "finished";
  winner: "player" | "opponent" | null;
  actionLog: ActionLogEntry[];
}

export type GameAction =
  | { type: "ADD_TO_HAND"; card: CardData }
  | { type: "REMOVE_FROM_PLAY"; side: "player"; slot: "active" | number }
  | { type: "DRAW_CARD"; cardId: string }
  | { type: "PLAY_POKEMON_ACTIVE"; cardId: string }
  | { type: "PLAY_POKEMON_BENCH"; cardId: string }
  | { type: "EVOLVE_POKEMON"; targetSlot: "active" | number; cardId: string }
  | { type: "ATTACH_ENERGY"; targetSlot: "active" | number }
  | { type: "PLAY_TRAINER"; cardId: string }
  | { type: "ATTACK"; attackIndex: number }
  | { type: "RETREAT"; newActiveSlot: number }
  | { type: "OPP_PLAY_ACTIVE"; card: CardData }
  | { type: "OPP_PLAY_BENCH"; card: CardData; slot: number }
  | { type: "OPP_ATTACH_ENERGY"; targetSlot: "active" | number }
  | { type: "OPP_ATTACK"; damage: number; attackName?: string }
  | { type: "OPP_RETREAT"; newActiveCard: CardData }
  | { type: "OPP_PLAY_TRAINER"; cardName: string }
  | { type: "KO_POKEMON"; side: "player" | "opponent"; slot: "active" | number }
  | {
      type: "PROMOTE_POKEMON";
      side: "player" | "opponent";
      benchSlot: number;
    }
  | {
      type: "SET_STATUS";
      side: "player" | "opponent";
      slot: "active" | number;
      status: StatusCondition | null;
    }
  | {
      type: "SET_HP";
      side: "player" | "opponent";
      slot: "active" | number;
      hp: number;
    }
  | { type: "NEW_TURN" }
  | { type: "END_GAME"; winner: "player" | "opponent" };

export interface Recommendation {
  action: string;
  reasoning: string;
  priority: "critical" | "high" | "medium" | "low";
  category:
    | "attack"
    | "retreat"
    | "energy"
    | "evolve"
    | "trainer"
    | "promote"
    | "threat";
  score: number;
  autoAction?: GameAction;
}
