import { db } from "@/db";
import { packs, packCards, cards } from "@/db/schema";
import { eq, like } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const allPacks = db.select().from(packs).all();

  const result = allPacks.map((pack) => {
    const cardCount = db
      .select()
      .from(packCards)
      .where(eq(packCards.pack_id, pack.id))
      .all().length;

    return { ...pack, card_count: cardCount };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, expansion } = body;

  if (!name?.trim() || !expansion?.trim()) {
    return NextResponse.json({ error: "name and expansion are required" }, { status: 400 });
  }

  const existing = db.select().from(packs).where(eq(packs.name, name.trim())).get();
  if (existing) {
    return NextResponse.json({ error: "Pack with this name already exists" }, { status: 409 });
  }

  const exp = expansion.trim().charAt(0).toUpperCase() + expansion.trim().slice(1);
  const newPack = db
    .insert(packs)
    .values({ name: name.trim(), expansion: exp })
    .returning()
    .get();

  const prefix = exp + " ";
  const matchingCards = db
    .select()
    .from(cards)
    .where(like(cards.id, `${prefix}%`))
    .all();

  let added = 0;
  for (const card of matchingCards) {
    db.insert(packCards)
      .values({ pack_id: newPack.id, card_id: card.id, is_exclusive: 0 })
      .onConflictDoNothing()
      .run();
    added++;
  }

  return NextResponse.json({ success: true, pack: newPack, cards_added: added });
}
