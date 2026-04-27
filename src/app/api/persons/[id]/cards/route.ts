import { db } from "@/db";
import { personCards, cards } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const personId = parseInt(id);

  const collection = db
    .select({
      card_id: personCards.card_id,
      quantity: personCards.quantity,
      added_at: personCards.added_at,
      card_name: cards.name,
      card_type: cards.type,
      card_image: cards.image_url,
      card_hp: cards.hp,
      card_rarity: cards.rarity,
    })
    .from(personCards)
    .leftJoin(cards, eq(personCards.card_id, cards.id))
    .where(eq(personCards.person_id, personId))
    .all();

  return NextResponse.json(collection);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const personId = parseInt(id);
  const body = await req.json();
  const { card_id, quantity = 1 } = body;

  const normalized = normalizeCode(card_id);
  if (!normalized) {
    return NextResponse.json({ error: "Invalid expansion code" }, { status: 400 });
  }

  const existingCard = db.select().from(cards).where(eq(cards.id, normalized)).get();
  if (!existingCard) {
    return NextResponse.json({ error: "Card not found. Add it via game8 scrape first." }, { status: 404 });
  }

  const existing = db
    .select()
    .from(personCards)
    .where(
      and(
        eq(personCards.person_id, personId),
        eq(personCards.card_id, normalized)
      )
    )
    .get();

  if (existing) {
    db.update(personCards)
      .set({ quantity: existing.quantity + quantity, added_at: new Date().toISOString() })
      .where(eq(personCards.id, existing.id))
      .run();
  } else {
    db.insert(personCards)
      .values({ person_id: personId, card_id: normalized, quantity, added_at: new Date().toISOString() })
      .run();
  }

  return NextResponse.json({ success: true, card_id: normalized });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const personId = parseInt(id);
  const { searchParams } = new URL(req.url);
  const cardId = searchParams.get("card_id");

  if (!cardId) {
    return NextResponse.json({ error: "card_id required" }, { status: 400 });
  }

  db.delete(personCards)
    .where(
      and(
        eq(personCards.person_id, personId),
        eq(personCards.card_id, cardId)
      )
    )
    .run();

  return NextResponse.json({ success: true });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const personId = parseInt(id);
  const body = await req.json();
  const { card_id, quantity } = body;

  if (!card_id || quantity === undefined) {
    return NextResponse.json({ error: "card_id and quantity required" }, { status: 400 });
  }

  if (quantity <= 0) {
    db.delete(personCards)
      .where(
        and(eq(personCards.person_id, personId), eq(personCards.card_id, card_id))
      )
      .run();
    return NextResponse.json({ success: true, removed: true });
  }

  db.update(personCards)
    .set({ quantity })
    .where(
      and(eq(personCards.person_id, personId), eq(personCards.card_id, card_id))
    )
    .run();

  return NextResponse.json({ success: true });
}