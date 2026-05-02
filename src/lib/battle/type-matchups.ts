export const TYPE_WEAKNESS_MAP: Record<string, string> = {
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

export const TYPE_COLORS: Record<string, string> = {
  Fire: "#ef4444",
  Water: "#3b82f6",
  Grass: "#22c55e",
  Lightning: "#eab308",
  Psychic: "#a855f7",
  Fighting: "#f97316",
  Darkness: "#4b5563",
  Metal: "#94a3b8",
  Dragon: "#8b5cf6",
  Colorless: "#d1d5db",
};

export const ALL_POKEMON_TYPES = [
  "Fire",
  "Water",
  "Grass",
  "Lightning",
  "Psychic",
  "Fighting",
  "Darkness",
  "Metal",
  "Dragon",
  "Colorless",
];

export function getWeakness(defenderType: string): string | null {
  return TYPE_WEAKNESS_MAP[defenderType] ?? null;
}

export function isWeakTo(
  defenderType: string,
  attackerType: string,
): boolean {
  return TYPE_WEAKNESS_MAP[defenderType] === attackerType;
}
