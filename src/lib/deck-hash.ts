import crypto from "crypto";

export function computeDeckHash(
  cards: { card_id: string; quantity: number }[]
): string {
  const sorted = [...cards]
    .sort((a, b) => a.card_id.localeCompare(b.card_id))
    .map((c) => `${c.card_id}:${c.quantity}`)
    .join("|");
  return crypto.createHash("sha256").update(sorted).digest("hex").slice(0, 16);
}
