export const EXPANSION_MAP: Record<string, string> = {
  A1: "Genetic Apex",
  A1a: "Mythical Island",
  A2: "Space-Time Smackdown",
  A2a: "Triumphant Light",
  A2b: "Shining Revelry",
  B1: "Crimson Blaze",
  B1a: "Mega Shine",
  B2: "Fantastical Parade",
  B3: "Pulsing Aura",
  "P-A": "Promo-A",
};

export function parseExpansionCode(code: string): {
  expansion: string;
  number: string;
} | null {
  const match = code.trim().match(/^([A-Za-z]\d[a-z]?|[Pp]-[A-Za-z])\s+(\d{1,3})$/);
  if (!match) return null;
  const raw = match[1];
  const expansion = raw.includes("-")
    ? raw.toUpperCase()
    : raw.charAt(0).toUpperCase() + raw.slice(1);
  return { expansion, number: match[2].padStart(3, "0") };
}

export function isValidExpansionCode(code: string): boolean {
  return parseExpansionCode(code) !== null;
}

export function normalizeCode(code: string): string | null {
  const parsed = parseExpansionCode(code);
  if (!parsed) return null;
  return `${parsed.expansion} ${parsed.number}`;
}

export function getExpansionName(code: string): string {
  const parsed = parseExpansionCode(code);
  if (!parsed) return "Unknown";
  return EXPANSION_MAP[parsed.expansion] ?? "Unknown";
}