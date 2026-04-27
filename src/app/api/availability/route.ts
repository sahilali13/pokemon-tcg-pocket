import { NextRequest, NextResponse } from "next/server";
import { computeAvailability } from "@/lib/availability";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const personId = searchParams.get("personId");

  if (!personId) {
    return NextResponse.json({ error: "personId required" }, { status: 400 });
  }

  const results = computeAvailability(parseInt(personId));

  for (const deck of results) {
    for (const m of deck.missing) {
      const card = db.select().from(cards).where(eq(cards.id, m.card_id)).get();
      m.card_name = card?.name ?? m.card_id;
    }
  }

  return NextResponse.json(results);
}