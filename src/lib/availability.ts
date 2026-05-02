import { db } from "@/db";
import { decks, deckCards, personCards, cards } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface DeckAvailability {
  deck_id: number;
  deck_name: string;
  total_cards: number;
  owned_cards: number;
  percentage: number;
  primary_type: string | null;
  missing: { card_id: string; card_name: string | null; needed: number; owned: number }[];
}

function functionalKey(card: {
  name: string | null;
  type: string | null;
  hp: number | null;
  stage: string | null;
  attacks: string | null;
  retreat_cost: number | null;
}): string {
  return [
    (card.name ?? "").toLowerCase(),
    (card.type ?? "").toLowerCase(),
    card.hp ?? 0,
    (card.stage ?? "").toLowerCase(),
    card.attacks ?? "",
    card.retreat_cost ?? 0,
  ].join("|");
}

export function computeAvailability(personId: number): DeckAvailability[] {
  const allDecks = db.select().from(decks).all();
  const allCards = db.select().from(cards).all();

  const cardById = new Map(allCards.map((c) => [c.id, c]));
  const functionalKeyById = new Map<string, string>();
  for (const c of allCards) {
    functionalKeyById.set(c.id, functionalKey(c));
  }

  const personOwnedByFuncKey = new Map<string, number>();
  const pCards = db
    .select()
    .from(personCards)
    .where(eq(personCards.person_id, personId))
    .all();
  for (const pc of pCards) {
    const fk = functionalKeyById.get(pc.card_id);
    if (!fk) continue;
    personOwnedByFuncKey.set(fk, (personOwnedByFuncKey.get(fk) ?? 0) + pc.quantity);
  }

  const results: DeckAvailability[] = [];

  for (const deck of allDecks) {
    const dCards = db
      .select()
      .from(deckCards)
      .where(eq(deckCards.deck_id, deck.id))
      .all();

    if (dCards.length === 0) continue;

    let totalCards = 0;
    let ownedCards = 0;
    const missing: DeckAvailability["missing"] = [];
    const usedFromFuncKey = new Map<string, number>();

    for (const dc of dCards) {
      totalCards += dc.quantity;
      const fk = functionalKeyById.get(dc.card_id);
      if (!fk) continue;

      const totalOwned = personOwnedByFuncKey.get(fk) ?? 0;
      const alreadyUsed = usedFromFuncKey.get(fk) ?? 0;
      const available = Math.max(0, totalOwned - alreadyUsed);
      const effective = Math.min(available, dc.quantity);
      ownedCards += effective;
      usedFromFuncKey.set(fk, alreadyUsed + effective);

      if (effective < dc.quantity) {
        const card = cardById.get(dc.card_id);
        missing.push({
          card_id: dc.card_id,
          card_name: card?.name ?? null,
          needed: dc.quantity,
          owned: effective,
        });
      }
    }

    const trainerTypes = ["Supporter", "Item", "Stadium", "Pokemon Tool"];
    const typeCounts: Record<string, number> = {};
    for (const dc of dCards) {
      const card = cardById.get(dc.card_id);
      if (card?.type && !trainerTypes.includes(card.type)) {
        typeCounts[card.type] = (typeCounts[card.type] ?? 0) + dc.quantity;
      }
    }
    const primaryType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    results.push({
      deck_id: deck.id,
      deck_name: deck.name,
      total_cards: totalCards,
      owned_cards: ownedCards,
      percentage: totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0,
      primary_type: primaryType,
      missing,
    });
  }

  results.sort((a, b) => b.percentage - a.percentage);
  return results;
}
