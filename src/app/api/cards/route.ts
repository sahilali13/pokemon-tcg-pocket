import { db } from "@/db";
import { cards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { normalizeCode } from "@/lib/expansion-codes";

export async function GET() {
  const allCards = db.select().from(cards).all();
  return NextResponse.json(allCards);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, name, type, hp, rarity, stage, image_url, game8_url } = body;

  const normalized = normalizeCode(id);
  if (!normalized) {
    return NextResponse.json({ error: "Invalid expansion code" }, { status: 400 });
  }

  const existing = db.select().from(cards).where(eq(cards.id, normalized)).get();

  if (existing) {
    const updates: Record<string, unknown> = {};
    if (name) updates.name = name;
    if (type) updates.type = type;
    if (hp) updates.hp = hp;
    if (rarity) updates.rarity = rarity;
    if (stage) updates.stage = stage;
    if (image_url) updates.image_url = image_url;
    if (game8_url) updates.game8_url = game8_url;

    if (Object.keys(updates).length > 0) {
      db.update(cards).set(updates).where(eq(cards.id, normalized)).run();
    }
  } else {
    db.insert(cards)
      .values({
        id: normalized,
        name: name ?? null,
        type: type ?? null,
        hp: hp ?? null,
        rarity: rarity ?? null,
        stage: stage ?? null,
        image_url: image_url ?? null,
        game8_url: game8_url ?? null,
      })
      .run();
  }

  return NextResponse.json({ success: true, id: normalized });
}
