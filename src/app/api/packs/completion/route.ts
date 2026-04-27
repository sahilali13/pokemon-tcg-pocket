import { db } from "@/db";
import { packs, packCards, personCards, cards } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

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

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const personId = searchParams.get("personId");

  if (!personId) {
    return NextResponse.json({ error: "personId required" }, { status: 400 });
  }

  const allCards = db.select().from(cards).all();
  const cardById = new Map(allCards.map((c) => [c.id, c]));
  const functionalKeyById = new Map<string, string>();
  for (const c of allCards) {
    functionalKeyById.set(c.id, functionalKey(c));
  }

  const personOwnedByFuncKey = new Set<string>();
  const pCards = db
    .select()
    .from(personCards)
    .where(eq(personCards.person_id, parseInt(personId)))
    .all();
  for (const pc of pCards) {
    const fk = functionalKeyById.get(pc.card_id);
    if (fk) personOwnedByFuncKey.add(fk);
  }

  const allPacks = db.select().from(packs).all();

  const results = allPacks.map((pack) => {
    const pckCards = db
      .select()
      .from(packCards)
      .where(eq(packCards.pack_id, pack.id))
      .all();

    let owned = 0;
    const missing: { card_id: string; card_name: string | null; card_image: string | null; is_exclusive: boolean }[] = [];

    for (const pc of pckCards) {
      const fk = functionalKeyById.get(pc.card_id);
      if (fk && personOwnedByFuncKey.has(fk)) {
        owned++;
      } else {
        const card = cardById.get(pc.card_id);
        missing.push({
          card_id: pc.card_id,
          card_name: card?.name ?? null,
          card_image: card?.image_url ?? null,
          is_exclusive: pc.is_exclusive === 1,
        });
      }
    }

    const total = pckCards.length;
    return {
      pack_id: pack.id,
      pack_name: pack.name,
      expansion: pack.expansion,
      total,
      owned,
      percentage: total > 0 ? Math.round((owned / total) * 100) : 0,
      missing,
    };
  });

  results.sort((a, b) => b.percentage - a.percentage);

  const recommended = results.reduce<typeof results[0] | null>((best, r) => {
    if (r.percentage === 100) return best;
    if (!best || r.percentage > best.percentage) return r;
    return best;
  }, null);

  return NextResponse.json({
    packs: results,
    recommended_pack_id: recommended?.pack_id ?? null,
  });
}
