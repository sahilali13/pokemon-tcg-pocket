import { db } from "@/db";
import { decks, deckCards, cards } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const allDecks = db.select().from(decks).orderBy(asc(decks.name)).all();

  const result = allDecks.map((deck) => {
    const dCards = db
      .select({
        card_id: deckCards.card_id,
        quantity: deckCards.quantity,
        card_name: cards.name,
        card_image: cards.image_url,
      })
      .from(deckCards)
      .leftJoin(cards, eq(deckCards.card_id, cards.id))
      .where(eq(deckCards.deck_id, deck.id))
      .all();

    const totalCards = dCards.reduce((sum, c) => sum + c.quantity, 0);

    return { ...deck, cards: dCards, total_cards: totalCards };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: "Deck name is required" }, { status: 400 });
  }

  const existing = db.select().from(decks).where(eq(decks.name, name.trim())).get();
  if (existing) {
    return NextResponse.json({ error: "A deck with this name already exists" }, { status: 409 });
  }

  const result = db.insert(decks).values({ name: name.trim() }).returning().get();
  return NextResponse.json(result);
}