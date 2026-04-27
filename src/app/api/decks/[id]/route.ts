import { db } from "@/db";
import { decks, deckCards, cards } from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { computeDeckHash } from "@/lib/deck-hash";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const deck = db.select().from(decks).where(eq(decks.id, parseInt(id))).get();
  if (!deck) {
    return NextResponse.json({ error: "Deck not found" }, { status: 404 });
  }

  const dCards = db
    .select({
      card_id: deckCards.card_id,
      quantity: deckCards.quantity,
      card_name: cards.name,
      card_image: cards.image_url,
      card_type: cards.type,
      card_rarity: cards.rarity,
    })
    .from(deckCards)
    .leftJoin(cards, eq(deckCards.card_id, cards.id))
    .where(eq(deckCards.deck_id, deck.id))
    .all();

  const totalCards = dCards.reduce((sum, c) => sum + c.quantity, 0);

  return NextResponse.json({ ...deck, cards: dCards, total_cards: totalCards });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const deckId = parseInt(id);

  if (body.name !== undefined) {
    const nameConflict = db
      .select()
      .from(decks)
      .where(and(eq(decks.name, body.name.trim()), ne(decks.id, deckId)))
      .get();
    if (nameConflict) {
      return NextResponse.json({ error: "A deck with this name already exists" }, { status: 409 });
    }
    db.update(decks).set({ name: body.name.trim() }).where(eq(decks.id, deckId)).run();
  }

  if (body.cards !== undefined) {
    const hash = computeDeckHash(body.cards);

    if (body.cards.length > 0) {
      const hashConflict = db
        .select()
        .from(decks)
        .where(and(eq(decks.card_hash, hash), ne(decks.id, deckId)))
        .get();
      if (hashConflict) {
        return NextResponse.json(
          { error: `This card combination already exists as "${hashConflict.name}"` },
          { status: 409 }
        );
      }
    }

    db.delete(deckCards).where(eq(deckCards.deck_id, deckId)).run();

    for (const card of body.cards) {
      db.insert(deckCards)
        .values({ deck_id: deckId, card_id: card.card_id, quantity: card.quantity })
        .run();
    }

    db.update(decks)
      .set({ card_hash: body.cards.length > 0 ? hash : null })
      .where(eq(decks.id, deckId))
      .run();
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  db.delete(decks).where(eq(decks.id, parseInt(id))).run();
  return NextResponse.json({ success: true });
}