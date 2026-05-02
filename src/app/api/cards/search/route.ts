import { db } from "@/db";
import { cards } from "@/db/schema";
import { like, and, notInArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

const TRAINER_TYPES = ["Supporter", "Item", "Stadium", "Pokemon Tool"];

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const pokemonOnly = req.nextUrl.searchParams.get("type") === "pokemon";
  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  const conditions = [like(cards.name, `%${q}%`)];
  if (pokemonOnly) {
    conditions.push(notInArray(cards.type, TRAINER_TYPES));
  }

  const results = db
    .select()
    .from(cards)
    .where(and(...conditions))
    .limit(15)
    .all();

  const parsed = results.map((c) => ({
    ...c,
    attacks: c.attacks ? JSON.parse(c.attacks) : [],
    hp: c.hp ?? 0,
    retreat_cost: c.retreat_cost ?? 0,
  }));

  return NextResponse.json(parsed);
}
